import type { Request, RequestHandler, Response } from "express";
import crypto from "node:crypto";
import { publicIdentifierFrom } from "./linkedinPublicIdentifier";
import {
  configuredLimit,
  createAnalysisCapacity,
  reserveQuotas,
  type Product,
  type Query,
  type Quota,
} from "./publicLeadLimits";
import type { PublicLeadRefusal } from "../../shared/publicLeadLimits";

/**
 * Recherche de profil LinkedIn des lead magnets publics (« Partir ou rester », « Offres ») :
 * par prénom et nom, et lecture d'un profil choisi. Chaque appel consomme des crédits HarvestAPI,
 * donc chaque route passe par la même admission : validation, capacité concurrente, quotas
 * par adresse et plafond global du jour (comptés par produit), 503 si le fournisseur échoue.
 *
 * Variables d'environnement, préfixées par produit (`LEAVE_LEAD`, `OFFERS_LEAD`…) :
 * `<P>_SEARCH_MAX_CONCURRENT` (10), `<P>_CAPACITY_WAIT_MS` (20 000),
 * `<P>_SEARCH_IP_HOUR_LIMIT` (20), `<P>_SEARCH_GLOBAL_DAY_LIMIT` (1000),
 * `<P>_PROFILE_IP_HOUR_LIMIT` (20), `<P>_PROFILE_GLOBAL_DAY_LIMIT` (1000).
 */

type Reject = (res: Response, reason: PublicLeadRefusal, retryAfter?: number, limit?: number | null, windowSeconds?: number | null) => void;

export interface LeadProfileSearchOptions {
  product: Product;
  /** Préfixe des variables d'environnement, par exemple `LEAVE_LEAD`. */
  env: string;
  query: Query;
  reject: Reject;
  ready(): Promise<void>;
  clientKey(req: Request): string;
  /** Message affiché quand le fournisseur ne répond pas. */
  unavailable: string;
  log: string;
}

export function createLeadProfileSearch(options: LeadProfileSearchOptions) {
  const { product, env, query, reject, ready, clientKey } = options;
  const limit = configuredLimit(`${env}_SEARCH_MAX_CONCURRENT`, 10);
  const capacity = createAnalysisCapacity(limit, limit, configuredLimit(`${env}_CAPACITY_WAIT_MS`, 20_000));
  // Lus à chaque requête : un changement de variable s'applique sans redémarrage (et dans les tests).
  const quotas = (kind: "search" | "profile", key: string): Quota[] => {
    const upper = kind.toUpperCase();
    return [
      { key: `${product}-${kind}-hour:${key}`, limit: configuredLimit(`${env}_${upper}_IP_HOUR_LIMIT`, 20), seconds: 3600, reason: "ip_hour" },
      { key: `${product}-${kind}-global-day`, limit: configuredLimit(`${env}_${upper}_GLOBAL_DAY_LIMIT`, 1000), seconds: 86400, reason: "global_day" },
    ];
  };

  /** Admission commune, puis appel au fournisseur ; `work` ne tourne que si tout est accepté. */
  async function admitted(kind: "search" | "profile", req: Request, res: Response, work: () => Promise<unknown>, unavailable: string) {
    res.locals.leadRequestId = crypto.randomUUID();
    const release = await capacity.acquire(true);
    if (!release) { reject(res, "capacity", 60, limit); return; }
    try {
      await ready();
      const decision = await reserveQuotas(query, product, quotas(kind, clientKey(req)), true);
      if (!decision.allowed) { reject(res, decision.reason, decision.retryAfter, decision.limit, decision.windowSeconds); return; }
      if (req.aborted || res.destroyed) return;
      res.json(await work());
    } catch {
      console.error(`[${options.log}] ${kind} unavailable`);
      if (!res.headersSent) res.status(503).json({ error: unavailable });
    } finally {
      release();
    }
  }

  /** `POST { firstName, lastName }` → `{ profiles }` (10 au plus). */
  const searchHandler = <T>(search: (firstName: string, lastName: string) => Promise<T[]>): RequestHandler => async (req, res) => {
    const firstName = typeof req.body?.firstName === "string" ? req.body.firstName.trim() : "";
    const lastName = typeof req.body?.lastName === "string" ? req.body.lastName.trim() : "";
    if (!firstName || !lastName || firstName.length > 60 || lastName.length > 60) {
      res.status(400).json({ error: "Indiquez votre prénom et votre nom." });
      return;
    }
    await admitted("search", req, res, async () => ({ profiles: await search(firstName, lastName) }), options.unavailable);
  };

  /** `POST { profile }` (lien linkedin.com/in/… ou identifiant public) → résumé du profil. */
  const profileHandler = <T>(read: (publicIdentifier: string) => Promise<T>, unavailable: string): RequestHandler => async (req, res) => {
    const publicIdentifier = publicIdentifierFrom(req.body?.profile);
    if (!publicIdentifier) {
      res.status(400).json({ error: "Cette adresse de profil LinkedIn n’est pas reconnue. Elle ressemble à linkedin.com/in/votre-nom." });
      return;
    }
    await admitted("profile", req, res, () => read(publicIdentifier), unavailable);
  };

  return { searchHandler, profileHandler };
}
