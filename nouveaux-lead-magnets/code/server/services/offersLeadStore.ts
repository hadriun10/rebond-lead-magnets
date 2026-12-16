import { pool } from "../db";
import { getUserId } from "../auth/session";
import { initializePublicLeadSchema } from "./publicLeadSchema";
import { fetchProfile, searchProfiles } from "./linkedinLeadHarvest";
import { findOffersForLead } from "./offersLeadSearch";
import { fetchOffersLeadLatest } from "../lib/offersLeadLatest";
import { offersProfileSummary, parseOffersSearch, type OffersLeadStored } from "../../shared/offersLead";
import type { OffersLeadDeps, OffersLeadStore } from "../routes/offersLeadRoutes";

/**
 * Table additive du lead magnet « Offres pour ma carrière », créée au démarrage comme celle de
 * « Partir ou rester » (CREATE TABLE IF NOT EXISTS, aucune table existante modifiée).
 */
export const OFFERS_LEAD_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS offers_lead_results (
    id uuid PRIMARY KEY,
    ip_hash text NOT NULL,
    search jsonb NOT NULL,
    profile jsonb,
    offers jsonb NOT NULL,
    total_count integer NOT NULL,
    very_compatible_count integer NOT NULL,
    total_capped boolean NOT NULL DEFAULT false,
    expires_at timestamptz NOT NULL,
    claimed_user_id varchar REFERENCES users(id) ON DELETE CASCADE,
    claimed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  "CREATE INDEX IF NOT EXISTS offers_lead_results_expiry_idx ON offers_lead_results (expires_at) WHERE claimed_user_id IS NULL",
  "CREATE INDEX IF NOT EXISTS offers_lead_results_owner_idx ON offers_lead_results (claimed_user_id, created_at DESC) WHERE claimed_user_id IS NOT NULL",
] as const;

const COLUMNS = "id::text, search, offers, total_count, very_compatible_count, total_capped, created_at, expires_at, claimed_user_id";

function toRecord(row: any): OffersLeadStored | null {
  const search = row ? parseOffersSearch(row.search) : null;
  if (!row || !search || !Array.isArray(row.offers)) return null;
  return {
    id: row.id, search, offers: row.offers,
    counts: { total: Number(row.total_count), veryCompatible: Number(row.very_compatible_count), capped: row.total_capped === true },
    createdAt: new Date(row.created_at), expiresAt: new Date(row.expires_at),
    claimedUserId: row.claimed_user_id ?? null,
  };
}

export const sqlOffersLeadStore: OffersLeadStore = {
  async insert({ id, clientKey, search, profile, offers, counts, userId, expiresAt }) {
    await pool.query(`
      INSERT INTO offers_lead_results (id, ip_hash, search, profile, offers, total_count, very_compatible_count, total_capped,
        expires_at, claimed_user_id, claimed_at)
      VALUES ($1::uuid, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6, $7, $8, $9::timestamptz, $10::varchar,
        CASE WHEN $10::varchar IS NULL THEN NULL ELSE now() END)
      ON CONFLICT (id) DO NOTHING
    `, [id, clientKey, JSON.stringify(search), profile ? JSON.stringify(profile) : null, JSON.stringify(offers),
      counts.total, counts.veryCompatible, counts.capped, expiresAt.toISOString(), userId]);
    const { rows } = await pool.query(`SELECT ${COLUMNS} FROM offers_lead_results WHERE id=$1::uuid`, [id]);
    const record = toRecord(rows[0]);
    if (!record) throw new Error("offers lead result unreadable");
    return record;
  },
  async read(id, userId) {
    const { rows } = await pool.query(`
      SELECT ${COLUMNS} FROM offers_lead_results WHERE id=$1::uuid
        AND ((claimed_user_id IS NULL AND expires_at > now()) OR claimed_user_id = $2::varchar)
    `, [id, userId]);
    return toRecord(rows[0]);
  },
  async claim(id, userId) {
    const { rows } = await pool.query(`
      UPDATE offers_lead_results SET claimed_user_id=$2::varchar, claimed_at=COALESCE(claimed_at, now())
      WHERE id=$1::uuid AND (claimed_user_id IS NULL OR claimed_user_id=$2::varchar)
        AND (expires_at > now() OR claimed_user_id=$2::varchar)
      RETURNING ${COLUMNS}
    `, [id, userId]);
    return toRecord(rows[0]);
  },
};

let schemaReady: Promise<void> | null = null;
export function initializeOffersLeadSchema(): Promise<void> {
  return schemaReady ??= (async () => {
    await initializePublicLeadSchema();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '10s'");
      await client.query("SET LOCAL statement_timeout = '15s'");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended('offers-lead:schema', 0))");
      for (const statement of OFFERS_LEAD_SCHEMA) await client.query(statement);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally { client.release(); }
  })().catch(error => { schemaReady = null; throw error; });
}

async function cleanupExpired() {
  try {
    await pool.query(`DELETE FROM offers_lead_results WHERE id IN (
      SELECT id FROM offers_lead_results WHERE claimed_user_id IS NULL AND expires_at <= now()
      ORDER BY expires_at LIMIT 100)`);
  } catch { console.warn("[Offers Lead] expired result cleanup unavailable"); }
}

let cleanupTimer: ReturnType<typeof setInterval> | undefined;
export async function initializeOffersLeadRoutes() {
  await initializeOffersLeadSchema();
  void cleanupExpired();
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => void cleanupExpired(), 3600_000);
  cleanupTimer.unref();
}

export function offersLeadDependencies(): OffersLeadDeps {
  return {
    store: sqlOffersLeadStore,
    query: (sql, parameters) => pool.query(sql, parameters),
    searchProfiles,
    readProfile: async publicIdentifier => offersProfileSummary(await fetchProfile(publicIdentifier), publicIdentifier),
    findOffers: findOffersForLead,
    latestOffers: fetchOffersLeadLatest,
    userId: req => (req.isAuthenticated?.() ? getUserId(req) : null) ?? null,
    ready: initializeOffersLeadSchema,
  };
}
