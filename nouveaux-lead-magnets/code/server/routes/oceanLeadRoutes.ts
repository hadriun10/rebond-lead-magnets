import type { Express, Request, RequestHandler, Response } from "express";
import crypto from "node:crypto";
import { startupPhase } from "../startupPhase";
import { getUserId, isAuthenticated } from "../auth/session";
import { publicCvClientKey } from "../lib/cvLeadAdmission";
import { createLeadRefusals } from "../lib/publicLeadLimits";
import type { PublicLeadRefusal } from "../../shared/publicLeadLimits";
import { isCompleteOcean, OCEAN_VERSION } from "../../shared/ocean";
import { publicOceanPreview } from "../services/oceanLeadInterpretation";
import { submitOcean } from "../services/oceanSubmission";
import {
  createPostgresOceanStore, OceanResultFailure, OceanSubmissionConflict, type OceanStore,
} from "../services/oceanResults";

/**
 * Lead magnet « Test OCEAN (Big Five) », copie du test RIASEC.
 * 44 réponses → 5 scores et 2 traits dominants, lecture éditoriale sans IA.
 * Sans compte, le rapport est coupé côté serveur (`publicOceanPreview`) ;
 * la connexion le rattache au compte (`claim`) et alimente les traits Big Five du profil.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface OceanLeadDeps {
  store: OceanStore;
  /** Compte connecté, ou null pour un visiteur. */
  userIdOf: (req: Request) => string | null;
  requireAuth: RequestHandler;
  /** Empreinte de l'adresse IP (jamais l'adresse en clair). */
  clientKeyOf: (req: Request) => string;
  refuse: (res: Response, reason: PublicLeadRefusal, retryAfter?: number, limit?: number | null, windowSeconds?: number | null) => void;
}

const defaultStore = createPostgresOceanStore();
let defaultRefusals: OceanLeadDeps["refuse"] | undefined;
const defaults = (): OceanLeadDeps => ({
  store: defaultStore,
  userIdOf: req => {
    const id = req.isAuthenticated?.() ? getUserId(req) : null;
    return id == null ? null : String(id);
  },
  requireAuth: isAuthenticated,
  clientKeyOf: publicCvClientKey,
  refuse: (...args) => {
    defaultRefusals ??= createLeadRefusals(async (sql, parameters) => (await import("../db")).pool.query(sql, parameters), "ocean");
    defaultRefusals(...args);
  },
});

function logOceanFailure(stage: string, error: unknown) {
  const failure = error instanceof OceanResultFailure ? error : null;
  const rawCode = (error as { code?: unknown } | null)?.code;
  const code = failure?.code ??
    (typeof rawCode === "string" && /^[0-9A-Z]{5}$/.test(rawCode) ? rawCode : "unavailable");
  console.error("[OCEAN] Operation failed", JSON.stringify({ stage: failure?.stage ?? stage, code }));
}

let cleanupTimer: ReturnType<typeof setInterval> | undefined;
export async function initializeOceanLeadRoutes(store: OceanStore = defaultStore) {
  await startupPhase("ocean_results_schema", async () => {
    try { await store.ready(); }
    catch (error) {
      const code = (error as { code?: unknown })?.code;
      console.warn("[OCEAN] Initialization failed", JSON.stringify({
        code: typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) ? code : "unavailable",
      }));
      throw error;
    }
  });
  void store.cleanup();
  if (!cleanupTimer) {
    cleanupTimer = setInterval(() => void store.cleanup(), 3600_000);
    cleanupTimer.unref();
  }
}

export function registerOceanLeadRoutes(app: Express, overrides: Partial<OceanLeadDeps> = {}) {
  const deps = { ...defaults(), ...overrides };
  const { store } = deps;
  app.use(["/api/public/ocean-lead", "/api/ocean-lead", "/api/me/psychometric-tests/ocean"], (_req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    next();
  });
  app.use(["/test-ocean/questions", "/test-ocean/resultat"], (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
  });
  app.post("/api/public/ocean-lead/result", async (req, res) => {
    if (!isCompleteOcean(req.body?.answers) ||
      (req.body?.questionnaireVersion && req.body.questionnaireVersion !== OCEAN_VERSION) ||
      (req.body?.submissionId !== undefined && (typeof req.body.submissionId !== "string" || !UUID.test(req.body.submissionId)))) {
      return res.status(400).json({ error: "Les 44 réponses valides sont nécessaires. / All 44 valid answers are required." });
    }
    res.locals.leadRequestId = crypto.randomUUID();
    try {
      const userId = deps.userIdOf(req);
      const outcome = await submitOcean(store, {
        submissionId: req.body.submissionId, clientKey: deps.clientKeyOf(req), userId,
        answers: req.body.answers, locale: req.body.locale === "en" ? "en" : "fr",
      });
      if (outcome.refusal) {
        const decision = outcome.refusal;
        deps.refuse(res, decision.reason, decision.retryAfter, decision.limit, decision.windowSeconds);
        return;
      }
      const result = outcome.result!;
      res.status(outcome.replayed ? 200 : 201).json({
        ...result, origin: "public",
        unlocked: Boolean(userId), report: userId ? result.report : publicOceanPreview(result.report),
      });
    } catch (error) {
      if (error instanceof OceanSubmissionConflict) return res.status(409).json({
        error: "Cette soumission ne correspond plus aux réponses conservées. / This submission no longer matches the saved answers.",
      });
      logOceanFailure("submission_handler", error);
      if (!res.headersSent) {
        res.setHeader("Retry-After", "30");
        res.status(503).json({ code: "OCEAN_RESULT_UNAVAILABLE", retryable: true, retryAfter: 30,
          error: "Résultat indisponible, vos réponses sont conservées. / Result unavailable; your answers are kept." });
      }
    }
  });
  app.post("/api/ocean-lead/:id/claim", deps.requireAuth, async (req, res) => {
    const userId = deps.userIdOf(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!UUID.test(req.params.id)) return res.status(400).json({ error: "Invalid result ID" });
    try {
      const result = await store.claim(req.params.id, userId);
      if (!result) return res.status(404).json({ error: "Résultat expiré ou inaccessible. / Result expired or inaccessible." });
      res.json(result);
    } catch (error) {
      logOceanFailure("claim_handler", error);
      res.status(503).json({ code: "OCEAN_CLAIM_UNAVAILABLE", retryable: true, error: "Rattachement indisponible. / Claim unavailable." });
    }
  });
  app.get("/api/public/ocean-lead/:id", async (req, res) => {
    if (!UUID.test(req.params.id)) return res.status(400).json({ error: "Invalid result ID" });
    const userId = deps.userIdOf(req);
    try {
      const stored = await store.read(req.params.id, userId);
      if (!stored) {
        if (req.get("X-OCEAN-Result-Verification") === "1") {
          console.error("[OCEAN] Operation failed", JSON.stringify({ stage: "result_read", code: "not_found" }));
        }
        return res.status(404).json({ error: "Résultat expiré ou inaccessible. / Result expired or inaccessible." });
      }
      const unlocked = Boolean(userId && stored.claimedUserId === userId);
      res.json({ ...stored.result, unlocked, expiresAt: stored.expiresAt,
        report: unlocked ? stored.result.report : publicOceanPreview(stored.result.report) });
    } catch (error) {
      logOceanFailure("result_read", error);
      res.status(503).json({ error: "Result unavailable" });
    }
  });
  app.get("/api/me/psychometric-tests/ocean", deps.requireAuth, async (req, res) => {
    const userId = deps.userIdOf(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    try { res.json(await store.latest(userId)); }
    catch (error) {
      logOceanFailure("profile_read", error);
      res.status(503).json({ code: "OCEAN_PROFILE_UNAVAILABLE", retryable: true, error: "Result unavailable" });
    }
  });
}
