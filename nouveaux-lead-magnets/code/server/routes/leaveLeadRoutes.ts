import type { Express, Request } from "express";
import crypto from "node:crypto";
import { publicCvClientKey } from "../lib/cvLeadAdmission";
import {
  configuredLimit,
  createLeadRefusals,
  reserveQuotas,
  type Query,
  type Quota,
} from "../lib/publicLeadLimits";
import { createLeadProfileSearch } from "../lib/publicLeadProfileSearch";
import { publicIdentifierFrom } from "../lib/linkedinPublicIdentifier";
import {
  isCompleteAnswers,
  leaveOrStayView,
  publicLeaveOrStayPreview,
  type LeaveOrStayAnswers,
  type LeaveOrStayLinkedin,
  type LeaveOrStayResult,
} from "../../shared/leaveOrStay";

/**
 * Lead magnet « Partir ou rester » (/partir-ou-rester).
 *
 * Le serveur enregistre les réponses et calcule le rapport. Sans compte, il n'envoie que l'aperçu
 * (`publicLeaveOrStayPreview`) : le texte caché ne quitte jamais le serveur. Créer un compte
 * rattache le diagnostic (route claim) et ouvre le rapport complet.
 *
 * Ce module ne dépend pas de la base : le stockage, les quotas et la session arrivent par `deps`
 * (branchement réel dans server/services/leaveLeadStore.ts, mémoire dans les tests et l'aperçu).
 */

export interface LeaveLeadRecord {
  id: string;
  answers: LeaveOrStayAnswers;
  linkedin: LeaveOrStayLinkedin | null;
  completedAt: Date;
  expiresAt: Date;
  claimedUserId: string | null;
}

export interface LeaveLeadStore {
  /** Enregistre le diagnostic ; si l'identifiant existe déjà, renvoie l'enregistrement existant. */
  insert(input: {
    id: string; clientKey: string; answers: LeaveOrStayAnswers; linkedin: LeaveOrStayLinkedin | null;
    userId: string | null; expiresAt: Date;
  }): Promise<LeaveLeadRecord>;
  /** Diagnostic anonyme encore valide, ou diagnostic rattaché à ce compte. */
  read(id: string, userId: string | null): Promise<LeaveLeadRecord | null>;
  /** Rattache un diagnostic anonyme encore valide (ou déjà à ce compte) ; null sinon. */
  claim(id: string, userId: string): Promise<LeaveLeadRecord | null>;
}

export type LeaveLeadProfile = { publicIdentifier: string; name: string; position: string; location: string; photo: string | null };

export interface LeaveLeadDeps {
  store: LeaveLeadStore;
  /** Requêtes SQL des quotas publics et du compteur de refus (server/lib/publicLeadLimits.ts). */
  query: Query;
  search(firstName: string, lastName: string): Promise<LeaveLeadProfile[]>;
  userId(req: Request): string | null;
  /** Prépare les tables (création idempotente) avant la première requête. */
  ready(): Promise<void>;
  clientKey?(req: Request): string;
}

/** Un diagnostic sans compte reste lisible 7 jours ; rattaché à un compte, il est gardé. */
export const LEAVE_LEAD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEARCH_UNAVAILABLE = "La recherche est momentanément indisponible. Collez l’adresse de votre profil, onglet « Par lien ».";
const NOT_FOUND = "Ce diagnostic a expiré ou n’est plus accessible. Refaites-le, c’est gratuit et cela prend 5 minutes.";

function resultQuotas(key: string): Quota[] {
  return [
    { key: `leave-result-hour:${key}`, limit: configuredLimit("LEAVE_LEAD_IP_HOUR_LIMIT", 20), seconds: 3600, reason: "ip_hour" },
    { key: `leave-result-day:${key}`, limit: configuredLimit("LEAVE_LEAD_IP_DAY_LIMIT", 60), seconds: 86400, reason: "ip_day" },
    { key: "leave-result-global-day", limit: configuredLimit("LEAVE_LEAD_GLOBAL_DAY_LIMIT", 5000), seconds: 86400, reason: "global_day" },
  ];
}

function linkedinOf(value: unknown): LeaveOrStayLinkedin | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) return undefined;
  const publicIdentifier = publicIdentifierFrom((value as any).publicIdentifier);
  const name = typeof (value as any).name === "string" ? (value as any).name.trim().slice(0, 120) : "";
  return publicIdentifier ? { publicIdentifier, name } : undefined;
}

/** Rapport complet pour le compte propriétaire, aperçu pour tous les autres. */
export function leaveLeadResult(record: LeaveLeadRecord, userId: string | null): LeaveOrStayResult {
  const unlocked = Boolean(userId && record.claimedUserId === userId);
  const view = leaveOrStayView(record.answers, record.completedAt);
  return {
    id: record.id,
    completedAt: record.completedAt.toISOString(),
    expiresAt: record.claimedUserId ? null : record.expiresAt.toISOString(),
    unlocked,
    view: unlocked ? view : publicLeaveOrStayPreview(view),
  };
}

export function registerLeaveLeadRoutes(app: Express, deps: LeaveLeadDeps) {
  const reject = createLeadRefusals(deps.query, "leave");
  const clientKey = deps.clientKey ?? publicCvClientKey;
  const profileSearch = createLeadProfileSearch({
    product: "leave", env: "LEAVE_LEAD", query: deps.query, reject, ready: () => deps.ready(), clientKey,
    unavailable: SEARCH_UNAVAILABLE, log: "Leave Lead",
  });

  app.use(["/partir-ou-rester/questions", "/partir-ou-rester/chargement", "/partir-ou-rester/resultat"], (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
  });
  app.use(["/api/public/leave-lead", "/api/leave-lead"], (_req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Vary", "Cookie");
    next();
  });

  // Même recherche que l'estimation de salaire : on retrouve son profil par prénom et nom.
  app.post("/api/public/leave-lead/search", profileSearch.searchHandler((firstName, lastName) => deps.search(firstName, lastName)));

  app.post("/api/public/leave-lead/result", async (req, res) => {
    const id = req.body?.id;
    const linkedin = linkedinOf(req.body?.linkedin);
    if (typeof id !== "string" || !UUID.test(id) || !isCompleteAnswers(req.body?.answers)) {
      return res.status(400).json({ error: "Les 25 réponses du diagnostic sont nécessaires." });
    }
    if (linkedin === undefined) {
      return res.status(400).json({ error: "Cette adresse de profil LinkedIn n’est pas reconnue. Elle ressemble à linkedin.com/in/votre-nom." });
    }
    const answers: LeaveOrStayAnswers = { scale: req.body.answers.scale, magic: req.body.answers.magic, linkedin: req.body.answers.linkedin };
    res.locals.leadRequestId = crypto.randomUUID();
    const userId = deps.userId(req);
    try {
      await deps.ready();
      const key = clientKey(req);
      const decision = await reserveQuotas(deps.query, "leave", resultQuotas(key), true);
      if (!decision.allowed) { reject(res, decision.reason, decision.retryAfter, decision.limit, decision.windowSeconds); return; }
      const record = await deps.store.insert({
        id, clientKey: key, answers, linkedin, userId, expiresAt: new Date(Date.now() + LEAVE_LEAD_TTL_MS),
      });
      // Un renvoi du même identifiant avec d'autres réponses ne réécrit jamais un diagnostic.
      if (JSON.stringify(record.answers) !== JSON.stringify(answers)) {
        return res.status(409).json({ error: "Ce diagnostic existe déjà avec d’autres réponses." });
      }
      const visible = await deps.store.read(id, userId);
      if (!visible) return res.status(404).json({ error: NOT_FOUND });
      res.status(201).json(leaveLeadResult(visible, userId));
    } catch {
      console.error("[Leave Lead] result unavailable");
      if (!res.headersSent) res.status(503).json({ error: "Votre diagnostic n’a pas pu être enregistré. Vos réponses sont gardées, réessayez dans un instant." });
    }
  });

  app.get("/api/public/leave-lead/:id", async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: NOT_FOUND });
    const userId = deps.userId(req);
    try {
      await deps.ready();
      const record = await deps.store.read(req.params.id, userId);
      if (!record) return res.status(404).json({ error: NOT_FOUND });
      res.json(leaveLeadResult(record, userId));
    } catch {
      console.error("[Leave Lead] read unavailable");
      res.status(503).json({ error: "Impossible d’ouvrir ce diagnostic pour le moment. Réessayez dans un instant." });
    }
  });

  // Débloquer : rattache le diagnostic au compte connecté et renvoie le rapport complet.
  app.post("/api/leave-lead/:id/claim", async (req, res) => {
    const userId = deps.userId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!UUID.test(req.params.id)) return res.status(400).json({ error: "Identifiant de diagnostic invalide." });
    try {
      await deps.ready();
      const record = await deps.store.claim(req.params.id, userId);
      if (!record) return res.status(404).json({ error: "Diagnostic expiré ou déjà rattaché à un autre compte." });
      res.json(leaveLeadResult(record, userId));
    } catch {
      console.error("[Leave Lead] claim unavailable");
      res.status(503).json({ error: "Le rattachement est momentanément indisponible. Réessayez dans un instant." });
    }
  });
}

/** Stockage en mémoire : tests et aperçu local, jamais la production. */
export function createMemoryLeaveLeadStore(now: () => number = Date.now): LeaveLeadStore {
  const rows = new Map<string, LeaveLeadRecord>();
  const visible = (row: LeaveLeadRecord | undefined, userId: string | null) =>
    row && ((row.claimedUserId === null && row.expiresAt.getTime() > now()) || (userId !== null && row.claimedUserId === userId)) ? row : null;
  return {
    async insert({ id, answers, linkedin, userId, expiresAt }) {
      const existing = rows.get(id);
      if (existing) return existing;
      const row: LeaveLeadRecord = { id, answers, linkedin, completedAt: new Date(now()), expiresAt, claimedUserId: userId };
      rows.set(id, row);
      return row;
    },
    async read(id, userId) { return visible(rows.get(id), userId); },
    async claim(id, userId) {
      const row = visible(rows.get(id), userId);
      if (!row) return null;
      row.claimedUserId = userId;
      return row;
    },
  };
}
