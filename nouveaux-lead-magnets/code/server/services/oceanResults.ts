import type { PoolClient } from "@neondatabase/serverless";
import {
  OCEAN_ORDER, OCEAN_QUESTIONS, readOceanScores,
  type OceanAnswers, type OceanReport, type OceanResult,
} from "../../shared/ocean";
import type { Quota } from "../lib/publicLeadLimits";
import type { PublicLeadRefusal } from "../../shared/publicLeadLimits";
import { oceanResultSchemaStatements } from "./oceanResultSchema";
export { OCEAN_RESULT_SCHEMA } from "./oceanResultSchema";

/**
 * Storage of the public OCEAN results (`ocean_lead_results`).
 * Routes only talk to this interface: Postgres in production, memory for tests
 * and the local test bench. Same rules as RIASEC: an anonymous result expires,
 * a claimed one belongs to its account and feeds `user_personality_traits`.
 */
export class OceanSubmissionConflict extends Error {}
export class OceanResultFailure extends Error {
  readonly code: string;
  constructor(readonly stage: string, cause: unknown) {
    super("OCEAN operation unavailable");
    const code = (cause as { code?: unknown })?.code;
    this.code = typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) ? code : "unavailable";
  }
}
async function resultStage<T>(stage: string, work: () => Promise<T>): Promise<T> {
  try { return await work(); }
  catch (error) { throw error instanceof OceanResultFailure || error instanceof OceanSubmissionConflict ? error : new OceanResultFailure(stage, error); }
}

export type OceanRefusal = { allowed: false; reason: PublicLeadRefusal; retryAfter: number; limit: number; windowSeconds: number };
export type OceanPayload = { id: string; report: OceanReport; completedAt: string; expiresAt: string };
export type OceanSubmitOutcome = { result: OceanPayload; replayed: boolean; refusal?: never }
  | { refusal: OceanRefusal; result?: never; replayed?: never };
export interface NewOceanResult {
  id: string; clientKey: string; userId: string | null;
  answers: OceanAnswers; report: OceanReport; expiresAt: Date; quotas: Quota[];
}
export interface StoredOcean { result: OceanResult; expiresAt: string; claimedUserId: string | null }

export interface OceanStore {
  ready(): Promise<void>;
  /** Replays the same submission, refuses over quota, or stores a new result. */
  submit(row: NewOceanResult): Promise<OceanSubmitOutcome>;
  read(id: string, userId: string | null): Promise<StoredOcean | null>;
  claim(id: string, userId: string): Promise<OceanResult | null>;
  latest(userId: string): Promise<OceanResult | null>;
  cleanup(): Promise<void>;
}

export function oceanRowResult(row: any): OceanResult {
  const report: OceanReport = row.report;
  readOceanScores(report?.scores);
  return {
    id: row.id, origin: "public",
    completedAt: new Date(row.created_at ?? row.completed_at).toISOString(),
    report, unlocked: true,
  };
}

function replayOrConflict(stored: { claimed_user_id: string | null; expires_at: string | Date; report: OceanReport; answers: OceanAnswers; id: string; created_at: string | Date },
  row: NewOceanResult): OceanSubmitOutcome {
  if (stored.claimed_user_id !== row.userId ||
    (!row.userId && new Date(stored.expires_at).getTime() <= Date.now()) ||
    stored.report.locale !== row.report.locale ||
    !OCEAN_QUESTIONS.every(q => stored.answers[q.id] === row.answers[q.id])) throw new OceanSubmissionConflict();
  return { result: { id: stored.id, report: stored.report, completedAt: new Date(stored.created_at).toISOString(),
    expiresAt: new Date(stored.expires_at).toISOString() }, replayed: true };
}

// Big Five columns are shared with the masterclass quiz (quizType "big_five").
// The newest Big Five result wins; RIASEC and career values are never touched.
async function synchronizeOceanTraits(client: Pick<PoolClient, "query">, userId: string, result: OceanResult) {
  const source = { quizType: "big_five", attemptId: result.id, completedAt: result.completedAt,
    origin: "public", questionnaireVersion: result.report.questionnaireVersion };
  const values = [userId, ...OCEAN_ORDER.map(d => result.report.scores[d]), JSON.stringify([source]), result.completedAt];
  const sources = `CASE WHEN jsonb_typeof(user_personality_traits.source_attempts)='array'
    THEN user_personality_traits.source_attempts ELSE '[]'::jsonb END`;
  await resultStage("traits_update", () => client.query(`
    UPDATE user_personality_traits SET
      openness=$2, conscientiousness=$3, extraversion=$4, agreeableness=$5, neuroticism=$6,
      source_attempts=COALESCE((SELECT jsonb_agg(item) FROM jsonb_array_elements(${sources}) item
        WHERE item->>'quizType' IS DISTINCT FROM 'big_five'), '[]'::jsonb) || $7::jsonb,
      updated_at=now()
    WHERE user_id=$1 AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(${sources}) item
      WHERE item->>'quizType'='big_five' AND item->>'completedAt' > $8::text)
  `, values));
  await resultStage("traits_insert", () => client.query(`
    INSERT INTO user_personality_traits
      (user_id, openness, conscientiousness, extraversion, agreeableness, neuroticism, source_attempts, updated_at)
    SELECT $1::varchar, $2::integer, $3::integer, $4::integer, $5::integer, $6::integer, $7::jsonb, now()
    WHERE NOT EXISTS (SELECT 1 FROM user_personality_traits WHERE user_id=$1)
  `, values.slice(0, 7)));
}

// ── Postgres ────────────────────────────────────────────────────────────────

export function createPostgresOceanStore(): OceanStore {
  // Lazy import: the test bench and the DB-less tests never open a connection.
  const db = () => import("../db");
  let schemaReady: Promise<void> | null = null;
  const transaction = async <T>(lock: string, work: (client: PoolClient) => Promise<T>): Promise<T> => {
    const client = await resultStage("connect", async () => (await db()).pool.connect());
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '10s'");
      await client.query("SET LOCAL statement_timeout = '15s'");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [lock]);
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally { client.release(); }
  };
  const ready = async () => {
    schemaReady ??= (async () => {
      const { initializePublicLeadSchema } = await import("./publicLeadSchema");
      await transaction("ocean:schema", async client => {
        for (const statement of oceanResultSchemaStatements) await client.query(statement);
      });
      await initializePublicLeadSchema();
    })().catch(error => { schemaReady = null; throw error; });
    await schemaReady;
  };
  return {
    ready,
    async submit(row) {
      const { reserveQuotas } = await import("../lib/publicLeadLimits");
      return resultStage("submission", () => transaction(`ocean-submission:${row.id}`, async client => {
        const stored = (await client.query("SELECT * FROM ocean_lead_results WHERE id=$1", [row.id])).rows[0];
        if (stored) return replayOrConflict(stored, row);
        const reservation = await reserveQuotas((sql, params) => client.query(sql, params), "ocean", row.quotas, true);
        if (!reservation.allowed) return { refusal: reservation as OceanRefusal };
        if (row.userId) await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`personality:${row.userId}`]);
        const inserted = (await client.query(`INSERT INTO ocean_lead_results
          (id, ip_hash, answers, report, expires_at, claimed_user_id, claimed_at)
          VALUES ($1,$2,$3::jsonb,$4::jsonb,$5,$6,CASE WHEN $6::varchar IS NULL THEN NULL ELSE now() END)
          RETURNING id, report, created_at, expires_at`,
        [row.id, row.clientKey, JSON.stringify(row.answers), JSON.stringify(row.report), row.expiresAt, row.userId])).rows[0];
        const result = oceanRowResult(inserted);
        if (row.userId) await synchronizeOceanTraits(client, row.userId, result);
        return { result: { id: result.id, report: result.report, completedAt: result.completedAt,
          expiresAt: new Date(inserted.expires_at).toISOString() }, replayed: false };
      }));
    },
    async read(id, userId) {
      const { rows } = await resultStage("result_read", async () => (await db()).pool.query(`
        SELECT id, report, created_at, expires_at, claimed_user_id FROM ocean_lead_results WHERE id=$1::uuid
        AND ((claimed_user_id IS NULL AND expires_at>now()) OR claimed_user_id=$2)`, [id, userId]));
      if (!rows[0]) return null;
      return { result: oceanRowResult(rows[0]), expiresAt: new Date(rows[0].expires_at).toISOString(), claimedUserId: rows[0].claimed_user_id };
    },
    async claim(id, userId) {
      return transaction(`personality:${userId}`, async client => {
        const { rows } = await resultStage("claim_write", () => client.query(`
          UPDATE ocean_lead_results
          SET claimed_user_id=$2, claimed_at=COALESCE(claimed_at, now())
          WHERE id=$1::uuid AND (claimed_user_id IS NULL OR claimed_user_id=$2)
            AND (expires_at > clock_timestamp() OR claimed_user_id=$2)
          RETURNING id, report, created_at, expires_at`, [id, userId]));
        if (!rows[0]) return null;
        const result = oceanRowResult(rows[0]);
        await synchronizeOceanTraits(client, userId, result);
        return { ...result, expiresAt: new Date(rows[0].expires_at).toISOString() };
      });
    },
    async latest(userId) {
      const { rows } = await resultStage("profile_read", async () => (await db()).pool.query(`
        SELECT id, report, created_at FROM ocean_lead_results WHERE claimed_user_id=$1
        ORDER BY created_at DESC, id DESC LIMIT 1`, [userId]));
      return rows[0] ? oceanRowResult(rows[0]) : null;
    },
    async cleanup() {
      try {
        await (await db()).pool.query(`DELETE FROM ocean_lead_results WHERE id IN (
          SELECT id FROM ocean_lead_results WHERE claimed_user_id IS NULL AND expires_at<=now()
          ORDER BY expires_at LIMIT 100)`);
      } catch { console.warn("[OCEAN] Expired result cleanup unavailable"); }
    },
  };
}

// ── Memory (tests, local test bench) ────────────────────────────────────────

type MemoryRow = { id: string; ip_hash: string; answers: OceanAnswers; report: OceanReport;
  expires_at: string; claimed_user_id: string | null; created_at: string };
export function createMemoryOceanStore(options: { maxPerClient?: number; now?: () => number } = {}): OceanStore & {
  rows: Map<string, MemoryRow>; traits: Map<string, Record<string, number>>;
} {
  const rows = new Map<string, MemoryRow>();
  const traits = new Map<string, Record<string, number>>();
  const counts = new Map<string, number>();
  const now = options.now ?? Date.now;
  const visible = (row: MemoryRow, userId: string | null) =>
    (row.claimed_user_id === null && Date.parse(row.expires_at) > now()) || (userId !== null && row.claimed_user_id === userId);
  const sync = (userId: string, row: MemoryRow) => traits.set(userId, { ...row.report.scores });
  return {
    rows, traits,
    async ready() {},
    async submit(row) {
      const stored = rows.get(row.id);
      if (stored) return replayOrConflict(stored, row);
      const count = (counts.get(row.clientKey) ?? 0) + 1;
      const limit = options.maxPerClient ?? Infinity;
      if (count > limit) return { refusal: { allowed: false, reason: "ip_hour", retryAfter: 3600, limit, windowSeconds: 3600 } };
      counts.set(row.clientKey, count);
      const created: MemoryRow = { id: row.id, ip_hash: row.clientKey, answers: row.answers, report: row.report,
        expires_at: row.expiresAt.toISOString(), claimed_user_id: row.userId, created_at: new Date(now()).toISOString() };
      rows.set(row.id, created);
      if (row.userId) sync(row.userId, created);
      return { result: { id: row.id, report: row.report, completedAt: created.created_at, expiresAt: created.expires_at }, replayed: false };
    },
    async read(id, userId) {
      const row = rows.get(id);
      return row && visible(row, userId)
        ? { result: oceanRowResult(row), expiresAt: row.expires_at, claimedUserId: row.claimed_user_id } : null;
    },
    async claim(id, userId) {
      const row = rows.get(id);
      if (!row || !visible(row, userId) || (row.claimed_user_id && row.claimed_user_id !== userId)) return null;
      row.claimed_user_id = userId;
      sync(userId, row);
      return { ...oceanRowResult(row), expiresAt: row.expires_at };
    },
    async latest(userId) {
      const owned = [...rows.values()].filter(row => row.claimed_user_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return owned[0] ? oceanRowResult(owned[0]) : null;
    },
    async cleanup() {
      for (const [id, row] of rows) if (row.claimed_user_id === null && Date.parse(row.expires_at) <= now()) rows.delete(id);
    },
  };
}
