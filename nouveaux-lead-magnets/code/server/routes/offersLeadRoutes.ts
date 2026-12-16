import type { Express, Request } from "express";
import crypto from "node:crypto";
import { publicCvClientKey } from "../lib/cvLeadAdmission";
import {
  configuredLimit,
  createAnalysisCapacity,
  createLeadRefusals,
  reserveQuotas,
  type Query,
  type Quota,
} from "../lib/publicLeadLimits";
import { createLeadProfileSearch } from "../lib/publicLeadProfileSearch";
import {
  offersLeadView,
  parseOffersProfile,
  parseOffersSearch,
  type OffersLeadCounts,
  type OffersLeadLatest,
  type OffersLeadOffer,
  type OffersLeadProfile,
  type OffersLeadResult,
  type OffersLeadSearch,
  type OffersLeadStored,
} from "../../shared/offersLead";

/**
 * Lead magnet « Offres pour ma carrière » (/offres-emploi-parcours).
 *
 * 1. Recherche du profil LinkedIn (par nom, ou lecture d'un profil) : HarvestAPI, payant, sous quotas.
 * 2. Résultat : le serveur interroge le pool d'offres de Rebond (dépendance `findOffers`),
 *    enregistre la liste triée et renvoie l'aperçu. Sans compte rattaché, seules les premières
 *    offres partent sur le réseau ; les suivantes sont remplacées par des emplacements vides.
 * 3. Créer un compte rattache le résultat (route claim) et ouvre toute la liste.
 *
 * Ce module ne dépend pas de la base : stockage, quotas, recherche LinkedIn et recherche d'offres
 * arrivent par `deps` (branchement réel dans server/services/offersLeadStore.ts, mémoire dans
 * les tests et l'aperçu local).
 */

export type OffersLeadFoundProfile = { publicIdentifier: string; name: string; position: string; location: string; photo: string | null };

export interface OffersLeadStore {
  /** Enregistre le résultat ; si l'identifiant existe déjà, renvoie l'enregistrement existant. */
  insert(input: {
    id: string; clientKey: string; search: OffersLeadSearch; profile: OffersLeadProfile | null;
    offers: OffersLeadOffer[]; counts: OffersLeadCounts; userId: string | null; expiresAt: Date;
  }): Promise<OffersLeadStored>;
  /** Résultat anonyme encore valide, ou résultat rattaché à ce compte. */
  read(id: string, userId: string | null): Promise<OffersLeadStored | null>;
  /** Rattache un résultat anonyme encore valide (ou déjà à ce compte) ; null sinon. */
  claim(id: string, userId: string): Promise<OffersLeadStored | null>;
}

/** Ville introuvable ou poste inexploitable : message rédigé pour la personne, réponse 422. */
export class OffersLeadInputError extends Error {}

export interface OffersLeadDeps {
  store: OffersLeadStore;
  /** Requêtes SQL des quotas publics et du compteur de refus (server/lib/publicLeadLimits.ts). */
  query: Query;
  searchProfiles(firstName: string, lastName: string): Promise<OffersLeadFoundProfile[]>;
  readProfile(publicIdentifier: string): Promise<OffersLeadProfile>;
  /** Offres en ligne correspondant au poste, dans le rayon choisi, triées par compatibilité. */
  findOffers(search: OffersLeadSearch): Promise<{ offers: OffersLeadOffer[]; counts: OffersLeadCounts }>;
  /** Fil « en direct » de la landing : les offres récemment ajoutées au pool (server/lib/offersLeadLatest.ts en production). */
  latestOffers(): Promise<OffersLeadLatest>;
  userId(req: Request): string | null;
  /** Prépare les tables (création idempotente) avant la première requête. */
  ready(): Promise<void>;
  clientKey?(req: Request): string;
}

/** Un résultat sans compte reste lisible 7 jours ; rattaché à un compte, il est gardé. */
export const OFFERS_LEAD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEARCH_UNAVAILABLE = "La recherche est momentanément indisponible. Collez l’adresse de votre profil, onglet « Par lien ».";
const PROFILE_UNAVAILABLE = "La lecture de votre profil est momentanément indisponible. Réessayez dans quelques instants.";
const NOT_FOUND = "Ces résultats ont expiré ou ne sont plus accessibles. Relancez la recherche, c’est gratuit.";
const RESULT_UNAVAILABLE = "La recherche de vos offres est momentanément indisponible. Réessayez dans un instant.";

function resultQuotas(key: string): Quota[] {
  // Pas de fournisseur payant ici, mais une recherche lourde dans le pool d'offres.
  return [
    { key: `offers-result-hour:${key}`, limit: configuredLimit("OFFERS_LEAD_IP_HOUR_LIMIT", 20), seconds: 3600, reason: "ip_hour" },
    { key: `offers-result-day:${key}`, limit: configuredLimit("OFFERS_LEAD_IP_DAY_LIMIT", 60), seconds: 86400, reason: "ip_day" },
    { key: "offers-result-global-day", limit: configuredLimit("OFFERS_LEAD_GLOBAL_DAY_LIMIT", 5000), seconds: 86400, reason: "global_day" },
  ];
}

const sameSearch = (a: OffersLeadSearch, b: OffersLeadSearch) => a.role === b.role && a.city === b.city && a.distance === b.distance;

/** Liste complète pour le compte propriétaire, aperçu pour tous les autres. */
export function offersLeadResult(stored: OffersLeadStored, userId: string | null): OffersLeadResult {
  return offersLeadView(stored, Boolean(userId && stored.claimedUserId === userId));
}

export function registerOffersLeadRoutes(app: Express, deps: OffersLeadDeps) {
  const reject = createLeadRefusals(deps.query, "offers");
  const clientKey = deps.clientKey ?? publicCvClientKey;
  const profileSearch = createLeadProfileSearch({
    product: "offers", env: "OFFERS_LEAD", query: deps.query, reject, ready: () => deps.ready(), clientKey,
    unavailable: SEARCH_UNAVAILABLE, log: "Offers Lead",
  });
  const resultLimit = configuredLimit("OFFERS_LEAD_RESULT_MAX_CONCURRENT", 4);
  const results = createAnalysisCapacity(resultLimit, resultLimit, configuredLimit("OFFERS_LEAD_CAPACITY_WAIT_MS", 20_000));

  // Pages volontairement hors index ; le chargement et les résultats ne se mettent jamais en cache.
  app.use("/offres-emploi-parcours", (req, res, next) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (/^\/(?:chargement|resultat)(?:\/|$)/.test(req.path)) res.setHeader("Cache-Control", "no-store");
    next();
  });
  // /latest est public et sans donnée personnelle : elle garde son propre Cache-Control (plus bas).
  app.use(["/api/public/offers-lead", "/api/offers-lead"], (req, res, next) => {
    if (req.path === "/latest") return next();
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Vary", "Cookie");
    next();
  });

  // Fil « en direct » de la landing (LiveOffers) : les offres récemment ajoutées au pool, en
  // mémoire ~60 s pour éviter une requête par visite — jamais de donnée personnelle ni de quota.
  let latestCache: { value: OffersLeadLatest; at: number } | null = null;
  let latestInFlight: Promise<OffersLeadLatest> | undefined;
  async function cachedLatestOffers(): Promise<OffersLeadLatest> {
    const ttlMs = configuredLimit("OFFERS_LEAD_LATEST_CACHE_MS", 60_000);
    const now = Date.now();
    if (latestCache && now - latestCache.at < ttlMs) return latestCache.value;
    latestInFlight ??= deps.latestOffers()
      .then(value => { latestCache = { value, at: Date.now() }; return value; })
      .finally(() => { latestInFlight = undefined; });
    return latestInFlight;
  }
  app.get("/api/public/offers-lead/latest", async (_req, res) => {
    try {
      const latest = await cachedLatestOffers();
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(latest);
    } catch {
      console.error("[Offers Lead] latest offers unavailable");
      res.status(503).json({ error: "Le fil des dernières offres est momentanément indisponible." });
    }
  });

  app.post("/api/public/offers-lead/search", profileSearch.searchHandler((firstName, lastName) => deps.searchProfiles(firstName, lastName)));
  app.post("/api/public/offers-lead/profile", profileSearch.profileHandler(publicIdentifier => deps.readProfile(publicIdentifier), PROFILE_UNAVAILABLE));

  app.post("/api/public/offers-lead/result", async (req, res) => {
    const id = req.body?.id;
    const search = parseOffersSearch(req.body?.search);
    if (typeof id !== "string" || !UUID.test(id) || !search) {
      return res.status(400).json({ error: "Indiquez le poste recherché, la ville et la distance." });
    }
    const profile = parseOffersProfile(req.body?.profile);
    res.locals.leadRequestId = crypto.randomUUID();
    const userId = deps.userId(req);
    try {
      await deps.ready();
      // Page de chargement rouverte : le résultat existe déjà, rien à recalculer ni à décompter.
      const existing = await deps.store.read(id, userId);
      if (existing) {
        if (!sameSearch(existing.search, search)) return res.status(409).json({ error: "Ces résultats existent déjà pour une autre recherche." });
        return res.status(201).json(offersLeadResult(existing, userId));
      }
    } catch {
      console.error("[Offers Lead] result unavailable");
      return res.status(503).json({ error: RESULT_UNAVAILABLE });
    }
    const release = await results.acquire(true);
    if (!release) { reject(res, "capacity", 60, resultLimit); return; }
    try {
      const key = clientKey(req);
      const decision = await reserveQuotas(deps.query, "offers", resultQuotas(key), true);
      if (!decision.allowed) { reject(res, decision.reason, decision.retryAfter, decision.limit, decision.windowSeconds); return; }
      const found = await deps.findOffers(search);
      const record = await deps.store.insert({
        id, clientKey: key, search, profile, offers: found.offers, counts: found.counts, userId,
        expiresAt: new Date(Date.now() + OFFERS_LEAD_TTL_MS),
      });
      // Un renvoi du même identifiant avec une autre recherche ne réécrit jamais un résultat.
      if (!sameSearch(record.search, search)) return res.status(409).json({ error: "Ces résultats existent déjà pour une autre recherche." });
      const visible = await deps.store.read(id, userId);
      if (!visible) return res.status(404).json({ error: NOT_FOUND });
      res.status(201).json(offersLeadResult(visible, userId));
    } catch (error) {
      if (error instanceof OffersLeadInputError) return res.status(422).json({ error: error.message });
      console.error("[Offers Lead] result unavailable", { code: typeof (error as any)?.code === "string" ? (error as any).code : "unavailable" });
      if (!res.headersSent) res.status(503).json({ error: RESULT_UNAVAILABLE });
    } finally {
      release();
    }
  });

  app.get("/api/public/offers-lead/:id", async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: NOT_FOUND });
    const userId = deps.userId(req);
    try {
      await deps.ready();
      const record = await deps.store.read(req.params.id, userId);
      if (!record) return res.status(404).json({ error: NOT_FOUND });
      res.json(offersLeadResult(record, userId));
    } catch {
      console.error("[Offers Lead] read unavailable");
      res.status(503).json({ error: "Impossible d’ouvrir vos offres pour le moment. Réessayez dans un instant." });
    }
  });

  // Débloquer : rattache le résultat au compte connecté et renvoie toute la liste.
  app.post("/api/offers-lead/:id/claim", async (req, res) => {
    const userId = deps.userId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!UUID.test(req.params.id)) return res.status(400).json({ error: "Identifiant de résultat invalide." });
    try {
      await deps.ready();
      const record = await deps.store.claim(req.params.id, userId);
      if (!record) return res.status(404).json({ error: "Résultats expirés ou déjà rattachés à un autre compte." });
      res.json(offersLeadResult(record, userId));
    } catch {
      console.error("[Offers Lead] claim unavailable");
      res.status(503).json({ error: "Le rattachement est momentanément indisponible. Réessayez dans un instant." });
    }
  });
}

/** Stockage en mémoire : tests et aperçu local, jamais la production. */
export function createMemoryOffersLeadStore(now: () => number = Date.now): OffersLeadStore {
  const rows = new Map<string, OffersLeadStored & { profile: OffersLeadProfile | null }>();
  const visible = (row: OffersLeadStored | undefined, userId: string | null) =>
    row && ((row.claimedUserId === null && row.expiresAt.getTime() > now()) || (userId !== null && row.claimedUserId === userId)) ? row : null;
  return {
    async insert({ id, search, profile, offers, counts, userId, expiresAt }) {
      const existing = rows.get(id);
      if (existing) return existing;
      const row = { id, search, profile, offers, counts, createdAt: new Date(now()), expiresAt, claimedUserId: userId };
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
