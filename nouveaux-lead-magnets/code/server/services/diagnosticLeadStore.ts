import { sql } from "drizzle-orm";
import type { DiagnosticReport } from "../../shared/diagnosticLead";
import type { DiagnosticAnswers } from "../../shared/diagnosticLeadQuestions";
import type { PublicLeadRefusal } from "../../shared/publicLeadLimits";

/**
 * Stockage des diagnostics de recherche d'emploi (table `diagnostic_lead_results`,
 * créée au démarrage comme les autres lead magnets).
 *
 * Les routes ne parlent qu'à cette interface : la version Postgres sert en
 * production, la version en mémoire sert aux tests et au banc d'essai local.
 */

/** Un diagnostic sans compte expire au bout de 24 h ; une fois rattaché à un compte, il reste. */
export const DIAGNOSTIC_RESULT_TTL_MS = 24 * 60 * 60 * 1000;

export type Admission =
  | { allowed: true }
  | { allowed: false; reason: PublicLeadRefusal; retryAfter: number; limit: number; windowSeconds: number };

export interface StoredDiagnostic {
  id: string;
  report: DiagnosticReport;
  expiresAt: string;
  /** Vrai quand le diagnostic appartient au compte qui le lit. */
  owned: boolean;
}

export interface NewDiagnostic {
  id: string;
  clientKey: string;
  answers: DiagnosticAnswers;
  report: DiagnosticReport;
  expiresAt: string;
  userId: string | null;
}

export interface DiagnosticLeadStore {
  ready(): Promise<void>;
  /** Compte une soumission pour cette adresse et refuse au-delà des quotas. */
  admit(clientKey: string): Promise<Admission>;
  /** `conflict` : cet identifiant existe déjà avec d'autres réponses. */
  insert(row: NewDiagnostic): Promise<{ status: "created" | "replayed" | "conflict"; stored?: StoredDiagnostic }>;
  read(id: string, userId: string | null): Promise<StoredDiagnostic | null>;
  claim(id: string, userId: string): Promise<StoredDiagnostic | null>;
  cleanup(): Promise<void>;
}

const sameAnswers = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

// ── Postgres ────────────────────────────────────────────────────────────────

export function createPostgresDiagnosticStore(): DiagnosticLeadStore {
  let schemaReady: Promise<void> | null = null;
  // Imports paresseux : le banc d'essai et les tests n'ouvrent jamais de connexion.
  const db = () => import("../db");
  const rows = (result: any): any[] => Array.isArray(result) ? result : Array.isArray(result?.rows) ? result.rows : [];
  const query = async (text: string, params: unknown[]) => (await db()).neonSql.query(text, params);
  const toStored = (row: any, userId: string | null): StoredDiagnostic => ({
    id: row.id, report: row.report, expiresAt: new Date(row.expires_at).toISOString(),
    owned: Boolean(userId && row.claimed_user_id === userId),
  });

  const ready = async () => {
    if (!schemaReady) {
      schemaReady = (async () => {
        const { initializePublicLeadSchema } = await import("./publicLeadSchema");
        const { boundedSchemaPreparation } = await import("../lib/boundedSchemaPreparation");
        await initializePublicLeadSchema();
        await boundedSchemaPreparation("diagnostic_lead_schema", async (execute) => {
          await execute(sql`SELECT pg_advisory_xact_lock(hashtextextended('diagnostic-lead:schema', 0))`);
          await execute(sql`
            CREATE TABLE IF NOT EXISTS diagnostic_lead_results (
              id uuid PRIMARY KEY,
              ip_hash text NOT NULL,
              answers jsonb NOT NULL,
              report jsonb NOT NULL,
              blocage text NOT NULL,
              expires_at timestamptz NOT NULL,
              claimed_user_id varchar REFERENCES users(id) ON DELETE CASCADE,
              claimed_at timestamptz,
              created_at timestamptz NOT NULL DEFAULT now()
            )
          `);
          await execute(sql`CREATE INDEX IF NOT EXISTS diagnostic_lead_results_expiry_idx ON diagnostic_lead_results (expires_at) WHERE claimed_user_id IS NULL`);
          await execute(sql`CREATE INDEX IF NOT EXISTS diagnostic_lead_results_owner_idx ON diagnostic_lead_results (claimed_user_id, created_at DESC) WHERE claimed_user_id IS NOT NULL`);
        });
      })().catch((error) => { schemaReady = null; throw error; });
    }
    await schemaReady;
  };

  return {
    ready,
    async admit(clientKey) {
      await ready();
      const { configuredLimit, reserveQuotas } = await import("../lib/publicLeadLimits");
      // Calcul gratuit, mais chaque soumission écrit une ligne : on borne par adresse et au total.
      const decision = await reserveQuotas(query, "diagnostic", [
        { key: `diagnostic-ip-hour:${clientKey}`, limit: configuredLimit("DIAGNOSTIC_LEAD_IP_HOUR_LIMIT", 20), seconds: 3600, reason: "ip_hour" },
        { key: `diagnostic-ip-day:${clientKey}`, limit: configuredLimit("DIAGNOSTIC_LEAD_IP_DAY_LIMIT", 60), seconds: 86400, reason: "ip_day" },
        { key: "diagnostic-global-day", limit: configuredLimit("DIAGNOSTIC_LEAD_GLOBAL_DAY_LIMIT", 5000), seconds: 86400, reason: "global_day" },
      ], true);
      return decision.allowed ? { allowed: true } : decision as Admission;
    },
    async insert(row) {
      await ready();
      const inserted = rows(await query(
        `INSERT INTO diagnostic_lead_results (id, ip_hash, answers, report, blocage, expires_at, claimed_user_id, claimed_at)
         VALUES ($1::uuid, $2, $3::jsonb, $4::jsonb, $5, $6::timestamptz, $7::varchar, CASE WHEN $7::varchar IS NULL THEN NULL ELSE now() END)
         ON CONFLICT (id) DO NOTHING
         RETURNING id, report, expires_at, claimed_user_id`,
        [row.id, row.clientKey, JSON.stringify(row.answers), JSON.stringify(row.report), row.report.blocage, row.expiresAt, row.userId],
      ));
      if (inserted[0]) return { status: "created", stored: toStored(inserted[0], row.userId) };
      // Même identifiant : une nouvelle tentative du même navigateur rejoue le résultat, sinon conflit.
      const existing = rows(await query(
        `SELECT id, answers, report, expires_at, claimed_user_id FROM diagnostic_lead_results
         WHERE id = $1::uuid AND ip_hash = $2 AND ((claimed_user_id IS NULL AND expires_at > now()) OR claimed_user_id = $3::varchar)`,
        [row.id, row.clientKey, row.userId],
      ))[0];
      if (!existing || !sameAnswers(existing.answers, row.answers)) return { status: "conflict" };
      return { status: "replayed", stored: toStored(existing, row.userId) };
    },
    async read(id, userId) {
      await ready();
      const row = rows(await query(
        `SELECT id, report, expires_at, claimed_user_id FROM diagnostic_lead_results
         WHERE id = $1::uuid AND ((claimed_user_id IS NULL AND expires_at > now()) OR claimed_user_id = $2::varchar)`,
        [id, userId],
      ))[0];
      return row ? toStored(row, userId) : null;
    },
    async claim(id, userId) {
      await ready();
      const row = rows(await query(
        `UPDATE diagnostic_lead_results
         SET claimed_user_id = $2::varchar, claimed_at = COALESCE(claimed_at, now())
         WHERE id = $1::uuid AND (claimed_user_id IS NULL OR claimed_user_id = $2::varchar)
           AND (expires_at > now() OR claimed_user_id = $2::varchar)
         RETURNING id, report, expires_at, claimed_user_id`,
        [id, userId],
      ))[0];
      return row ? toStored(row, userId) : null;
    },
    async cleanup() {
      try {
        await query(`DELETE FROM diagnostic_lead_results WHERE id IN (
          SELECT id FROM diagnostic_lead_results WHERE claimed_user_id IS NULL AND expires_at <= now()
          ORDER BY expires_at LIMIT 100)`, []);
      } catch { console.warn("[Diagnostic Lead] expired result cleanup unavailable"); }
    },
  };
}

// ── Mémoire (tests, banc d'essai local) ─────────────────────────────────────

export function createMemoryDiagnosticStore(options: { maxPerClient?: number; now?: () => number } = {}): DiagnosticLeadStore & {
  rows: Map<string, NewDiagnostic & { claimedUserId: string | null }>;
} {
  const rows = new Map<string, NewDiagnostic & { claimedUserId: string | null }>();
  const counts = new Map<string, number>();
  const now = options.now ?? Date.now;
  const visible = (row: { expiresAt: string; claimedUserId: string | null }, userId: string | null) =>
    (row.claimedUserId === null && Date.parse(row.expiresAt) > now()) || (userId !== null && row.claimedUserId === userId);
  const toStored = (row: NewDiagnostic & { claimedUserId: string | null }, userId: string | null): StoredDiagnostic => ({
    id: row.id, report: row.report, expiresAt: row.expiresAt, owned: Boolean(userId && row.claimedUserId === userId),
  });
  return {
    rows,
    async ready() {},
    async admit(clientKey) {
      const count = (counts.get(clientKey) ?? 0) + 1;
      const limit = options.maxPerClient ?? Infinity;
      if (count > limit) return { allowed: false, reason: "ip_hour", retryAfter: 3600, limit, windowSeconds: 3600 };
      counts.set(clientKey, count);
      return { allowed: true };
    },
    async insert(row) {
      const existing = rows.get(row.id);
      if (!existing) {
        const stored = { ...row, claimedUserId: row.userId };
        rows.set(row.id, stored);
        return { status: "created", stored: toStored(stored, row.userId) };
      }
      if (existing.clientKey !== row.clientKey || !visible(existing, row.userId) || !sameAnswers(existing.answers, row.answers)) {
        return { status: "conflict" };
      }
      return { status: "replayed", stored: toStored(existing, row.userId) };
    },
    async read(id, userId) {
      const row = rows.get(id);
      return row && visible(row, userId) ? toStored(row, userId) : null;
    },
    async claim(id, userId) {
      const row = rows.get(id);
      if (!row || !visible(row, userId) || (row.claimedUserId && row.claimedUserId !== userId)) return null;
      row.claimedUserId = userId;
      return toStored(row, userId);
    },
    async cleanup() {
      for (const [id, row] of rows) if (row.claimedUserId === null && Date.parse(row.expiresAt) <= now()) rows.delete(id);
    },
  };
}
