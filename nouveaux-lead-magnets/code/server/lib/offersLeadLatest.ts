import { neonSql } from "../db";
import { jobLocationLabel } from "../../shared/jobDisplayLocation";
import type { OffersLeadLatest, OffersLeadLatestOffer } from "../../shared/offersLead";

/**
 * Fil « en direct » de la landing « Offres pour ma carrière » (client/src/pages/OffersLeadLanding.tsx,
 * composant LiveOffers) : les offres ACTIVES les plus récemment ajoutées au pool, et le nombre
 * ajouté sur une fenêtre honnête.
 *
 * « Ajouté » = `scraped_at` (date de première collecte) : contrairement à `last_seen_at` (remis à
 * jour à chaque passage de synchro tant que l'offre existe encore) et à `posted_at` (parfois
 * repoussé par une republication à la source, cf. `globalJobPoolService` conflictSet), `scraped_at`
 * n'est jamais réécrit après l'insertion (voir server/services/globalJobPoolService.ts, le
 * conflictSet de l'upsert ON CONFLICT ne touche pas scraped_at) : c'est la vraie date d'ajout.
 *
 * Fenêtre de 24 h : la synchro quotidienne (`globalJobPoolService.syncDaily`, server/cron.ts,
 * 5:00 UTC) ajoute l'essentiel des nouvelles offres en un seul lot par jour — une fenêtre de
 * 24 h est honnête, contrairement à « ces 10 dernières minutes » (l'ancien texte factice de
 * offersLeadFixtures.ts).
 *
 * Index utilisé (aucun ajouté ici) : `gjp_active_fr_scraped_at_idx`, déployé et documenté dans
 * server/services/jobSearchCatalogContract.ts — `USING btree (scraped_at DESC) WHERE (status =
 * 'active' AND (country = 'FR' OR country IS NULL))`, exactement le prédicat des deux requêtes
 * ci-dessous (même filtre « active » que `getJobPoolCountSnapshot`, server/lib/jobPoolStatsCache.ts).
 */
export const OFFERS_LEAD_LATEST_WINDOW_HOURS = 24;
const OFFERS_LEAD_LATEST_LIMIT = 12;
const ACTIVE_FR = "status = 'active' AND (country = 'FR' OR country IS NULL)";

type LatestRow = { id: unknown; title: unknown; company: unknown; location: unknown; scraped_at: unknown };

function toLatestOffer(row: LatestRow): OffersLeadLatestOffer | null {
  const id = String(row.id ?? "").trim();
  const title = String(row.title ?? "").trim();
  const company = String(row.company ?? "").trim();
  const scrapedAt = new Date(String(row.scraped_at ?? ""));
  if (!id || !title || !company || !Number.isFinite(scrapedAt.getTime())) return null;
  const location = typeof row.location === "string" ? row.location : null;
  return {
    id,
    title: title.slice(0, 200),
    company: company.slice(0, 120),
    city: (jobLocationLabel({ location }) || "").slice(0, 120),
    addedAt: scrapedAt.toISOString(),
  };
}

/** Requête bornée (LIMIT) et indexée, sans base ni moteur : lecture directe du pool. */
export async function fetchOffersLeadLatest(): Promise<OffersLeadLatest> {
  const rows = await neonSql.query(
    `SELECT
       (SELECT count(*)::int FROM global_job_pool
          WHERE ${ACTIVE_FR} AND scraped_at >= now() - ($1::text || ' hours')::interval) AS added_count,
       (SELECT json_agg(t) FROM (
          SELECT id, title, company, location, scraped_at
          FROM global_job_pool
          WHERE ${ACTIVE_FR}
            AND title IS NOT NULL AND btrim(title) <> ''
            AND company IS NOT NULL AND btrim(company) <> ''
          ORDER BY scraped_at DESC
          LIMIT $2
       ) t) AS offers`,
    [OFFERS_LEAD_LATEST_WINDOW_HOURS, OFFERS_LEAD_LATEST_LIMIT],
    { fetchOptions: { signal: AbortSignal.timeout(5_000) } },
  );
  const row = rows[0];
  const addedCount = Number(row?.added_count);
  if (!Number.isSafeInteger(addedCount) || addedCount < 0) throw new Error("Invalid offers-lead latest snapshot");
  const rawOffers: LatestRow[] = Array.isArray(row?.offers) ? row.offers : [];
  const offers = rawOffers.map(toLatestOffer).filter((offer): offer is OffersLeadLatestOffer => offer !== null);
  return { offers, addedCount, windowHours: OFFERS_LEAD_LATEST_WINDOW_HOURS, generatedAt: new Date().toISOString() };
}
