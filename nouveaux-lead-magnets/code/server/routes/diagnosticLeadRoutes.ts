import type { Express, Request, RequestHandler } from "express";
import crypto from "node:crypto";
import { getUserId, isAuthenticated } from "../auth/session";
import { publicCvClientKey } from "../lib/cvLeadAdmission";
import { buildDiagnosticReport, publicDiagnosticPreview } from "../../shared/diagnosticLead";
import { DiagnosticAnswersError, DIAGNOSTIC_QUESTIONNAIRE_VERSION, parseDiagnosticAnswers } from "../../shared/diagnosticLeadQuestions";
import {
  createPostgresDiagnosticStore, DIAGNOSTIC_RESULT_TTL_MS,
  type DiagnosticLeadStore, type StoredDiagnostic,
} from "../services/diagnosticLeadStore";

/**
 * Lead magnet « Diagnostic de votre recherche d'emploi ».
 *
 * 15 réponses → blocage principal et plan sur 60 jours, calculés sans IA
 * (`shared/diagnosticLead.ts`). Sans compte, le rapport est coupé côté serveur
 * (`publicDiagnosticPreview`) ; la connexion le rattache au compte (`claim`).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXPIRED = "Ce diagnostic a expiré. Refaites-le, c’est gratuit et cela prend 5 minutes.";
const UNAVAILABLE = "Le diagnostic est momentanément indisponible. Vos réponses sont gardées dans cet onglet. Réessayez dans quelques instants.";

export interface DiagnosticLeadDeps {
  store: DiagnosticLeadStore;
  /** Compte connecté, ou null pour un visiteur. */
  userIdOf: (req: Request) => string | null;
  requireAuth: RequestHandler;
  /** Empreinte de l'adresse IP (jamais l'adresse en clair). */
  clientKeyOf: (req: Request) => string;
}

const defaultStore = createPostgresDiagnosticStore();
const defaults: DiagnosticLeadDeps = {
  store: defaultStore,
  userIdOf: (req) => {
    const id = req.isAuthenticated?.() ? getUserId(req) : null;
    return id == null ? null : String(id);
  },
  requireAuth: isAuthenticated,
  clientKeyOf: publicCvClientKey,
};

let cleanupTimer: ReturnType<typeof setInterval> | undefined;
/** Crée la table au démarrage (différé, comme les autres lead magnets), puis purge les diagnostics expirés. */
export async function initializeDiagnosticLeadRoutes(store: DiagnosticLeadStore = defaultStore): Promise<void> {
  await store.ready();
  void store.cleanup();
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => void store.cleanup(), 3600_000);
  cleanupTimer.unref();
}

function view(stored: StoredDiagnostic) {
  return {
    id: stored.id,
    expiresAt: stored.expiresAt,
    unlocked: stored.owned,
    report: stored.owned ? stored.report : publicDiagnosticPreview(stored.report),
  };
}

export function registerDiagnosticLeadRoutes(app: Express, overrides: Partial<DiagnosticLeadDeps> = {}): void {
  const deps = { ...defaults, ...overrides };
  const { store } = deps;

  app.use(["/diagnostic-recherche-emploi/questions", "/diagnostic-recherche-emploi/chargement", "/diagnostic-recherche-emploi/resultat"], (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
  });
  app.use(["/api/public/diagnostic-lead", "/api/diagnostic-lead"], (_req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Vary", "Cookie");
    next();
  });

  app.post("/api/public/diagnostic-lead/result", async (req, res) => {
    let answers;
    try {
      answers = parseDiagnosticAnswers(req.body?.answers);
    } catch (error) {
      const question = error instanceof DiagnosticAnswersError ? error.question : "answers";
      return res.status(400).json({ error: "Il manque une réponse. Revenez à la question concernée.", question });
    }
    const version = req.body?.questionnaireVersion;
    if (version !== undefined && version !== DIAGNOSTIC_QUESTIONNAIRE_VERSION) {
      return res.status(409).json({ error: "Le questionnaire a changé. Rechargez la page pour répondre à la nouvelle version." });
    }
    const submissionId = req.body?.submissionId;
    if (submissionId !== undefined && (typeof submissionId !== "string" || !UUID.test(submissionId))) {
      return res.status(400).json({ error: "Identifiant de diagnostic invalide." });
    }
    res.locals.leadRequestId = crypto.randomUUID();
    try {
      const userId = deps.userIdOf(req);
      const clientKey = deps.clientKeyOf(req);
      const admission = await store.admit(clientKey);
      if (!admission.allowed) {
        res.setHeader("Retry-After", String(admission.retryAfter));
        return res.status(429).json({
          error: "Vous avez fait beaucoup de diagnostics aujourd’hui. Revenez un peu plus tard.",
          reason: admission.reason, retryAfter: admission.retryAfter,
        });
      }
      const report = buildDiagnosticReport(answers);
      const outcome = await store.insert({
        id: submissionId ?? crypto.randomUUID(), clientKey, answers, report, userId,
        expiresAt: new Date(Date.now() + DIAGNOSTIC_RESULT_TTL_MS).toISOString(),
      });
      if (outcome.status === "conflict" || !outcome.stored) {
        return res.status(409).json({ error: "Ce diagnostic ne correspond plus à vos réponses. Rechargez la page." });
      }
      res.status(outcome.status === "created" ? 201 : 200).json(view(outcome.stored));
    } catch {
      // Jamais les réponses dans les journaux : seulement l'étape.
      console.error("[Diagnostic Lead] submission unavailable");
      if (!res.headersSent) {
        res.setHeader("Retry-After", "30");
        res.status(503).json({ error: UNAVAILABLE, retryable: true });
      }
    }
  });

  app.get("/api/public/diagnostic-lead/:id", async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(400).json({ error: "Identifiant de diagnostic invalide." });
    try {
      const stored = await store.read(req.params.id, deps.userIdOf(req));
      if (!stored) return res.status(404).json({ error: EXPIRED });
      res.json(view(stored));
    } catch {
      console.error("[Diagnostic Lead] result read unavailable");
      res.status(503).json({ error: "Impossible d’ouvrir ce diagnostic pour le moment. Réessayez dans quelques instants." });
    }
  });

  // Débloquer : rattache le diagnostic au compte connecté (une seule fois) et renvoie le rapport complet.
  app.post("/api/diagnostic-lead/:id/claim", deps.requireAuth, async (req, res) => {
    const userId = deps.userIdOf(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!UUID.test(req.params.id)) return res.status(400).json({ error: "Identifiant de diagnostic invalide." });
    try {
      const stored = await store.claim(req.params.id, userId);
      if (!stored) return res.status(404).json({ error: "Diagnostic introuvable, expiré ou déjà rattaché à un autre compte." });
      res.json(view(stored));
    } catch {
      console.error("[Diagnostic Lead] claim unavailable");
      res.status(503).json({ error: "Impossible de débloquer ce diagnostic pour le moment. Réessayez dans quelques instants." });
    }
  });
}
