import { pool } from "../db";
import { getUserId } from "../auth/session";
import { initializePublicLeadSchema } from "./publicLeadSchema";
import { searchProfiles } from "./linkedinLeadHarvest";
import { isCompleteAnswers, type LeaveOrStayLinkedin } from "../../shared/leaveOrStay";
import type { LeaveLeadDeps, LeaveLeadRecord, LeaveLeadStore } from "../routes/leaveLeadRoutes";

/**
 * Table additive du lead magnet « Partir ou rester », créée au démarrage comme celles du RIASEC
 * et de l'estimation de salaire (CREATE TABLE IF NOT EXISTS, aucune table existante modifiée).
 */
export const LEAVE_LEAD_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS leave_lead_results (
    id uuid PRIMARY KEY,
    ip_hash text NOT NULL,
    answers jsonb NOT NULL,
    linkedin jsonb,
    expires_at timestamptz NOT NULL,
    claimed_user_id varchar REFERENCES users(id) ON DELETE CASCADE,
    claimed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  "CREATE INDEX IF NOT EXISTS leave_lead_results_expiry_idx ON leave_lead_results (expires_at) WHERE claimed_user_id IS NULL",
  "CREATE INDEX IF NOT EXISTS leave_lead_results_owner_idx ON leave_lead_results (claimed_user_id, created_at DESC) WHERE claimed_user_id IS NOT NULL",
] as const;

const COLUMNS = "id::text, answers, linkedin, created_at, expires_at, claimed_user_id";

function toRecord(row: any): LeaveLeadRecord | null {
  if (!row || !isCompleteAnswers(row.answers)) return null;
  const linkedin = row.linkedin && typeof row.linkedin.publicIdentifier === "string" ? row.linkedin as LeaveOrStayLinkedin : null;
  return {
    id: row.id, answers: row.answers, linkedin,
    completedAt: new Date(row.created_at), expiresAt: new Date(row.expires_at),
    claimedUserId: row.claimed_user_id ?? null,
  };
}

export const sqlLeaveLeadStore: LeaveLeadStore = {
  async insert({ id, clientKey, answers, linkedin, userId, expiresAt }) {
    await pool.query(`
      INSERT INTO leave_lead_results (id, ip_hash, answers, linkedin, expires_at, claimed_user_id, claimed_at)
      VALUES ($1::uuid, $2, $3::jsonb, $4::jsonb, $5::timestamptz, $6::varchar, CASE WHEN $6::varchar IS NULL THEN NULL ELSE now() END)
      ON CONFLICT (id) DO NOTHING
    `, [id, clientKey, JSON.stringify(answers), linkedin ? JSON.stringify(linkedin) : null, expiresAt.toISOString(), userId]);
    const { rows } = await pool.query(`SELECT ${COLUMNS} FROM leave_lead_results WHERE id=$1::uuid`, [id]);
    const record = toRecord(rows[0]);
    if (!record) throw new Error("leave lead result unreadable");
    return record;
  },
  async read(id, userId) {
    const { rows } = await pool.query(`
      SELECT ${COLUMNS} FROM leave_lead_results WHERE id=$1::uuid
        AND ((claimed_user_id IS NULL AND expires_at > now()) OR claimed_user_id = $2::varchar)
    `, [id, userId]);
    return toRecord(rows[0]);
  },
  async claim(id, userId) {
    const { rows } = await pool.query(`
      UPDATE leave_lead_results SET claimed_user_id=$2::varchar, claimed_at=COALESCE(claimed_at, now())
      WHERE id=$1::uuid AND (claimed_user_id IS NULL OR claimed_user_id=$2::varchar)
        AND (expires_at > now() OR claimed_user_id=$2::varchar)
      RETURNING ${COLUMNS}
    `, [id, userId]);
    return toRecord(rows[0]);
  },
};

let schemaReady: Promise<void> | null = null;
export function initializeLeaveLeadSchema(): Promise<void> {
  return schemaReady ??= (async () => {
    await initializePublicLeadSchema();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '10s'");
      await client.query("SET LOCAL statement_timeout = '15s'");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended('leave-lead:schema', 0))");
      for (const statement of LEAVE_LEAD_SCHEMA) await client.query(statement);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally { client.release(); }
  })().catch(error => { schemaReady = null; throw error; });
}

async function cleanupExpired() {
  try {
    await pool.query(`DELETE FROM leave_lead_results WHERE id IN (
      SELECT id FROM leave_lead_results WHERE claimed_user_id IS NULL AND expires_at <= now()
      ORDER BY expires_at LIMIT 100)`);
  } catch { console.warn("[Leave Lead] expired result cleanup unavailable"); }
}

let cleanupTimer: ReturnType<typeof setInterval> | undefined;
export async function initializeLeaveLeadRoutes() {
  await initializeLeaveLeadSchema();
  void cleanupExpired();
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => void cleanupExpired(), 3600_000);
  cleanupTimer.unref();
}

export function leaveLeadDependencies(): LeaveLeadDeps {
  return {
    store: sqlLeaveLeadStore,
    query: (sql, parameters) => pool.query(sql, parameters),
    search: searchProfiles,
    userId: req => (req.isAuthenticated?.() ? getUserId(req) : null) ?? null,
    ready: initializeLeaveLeadSchema,
  };
}
