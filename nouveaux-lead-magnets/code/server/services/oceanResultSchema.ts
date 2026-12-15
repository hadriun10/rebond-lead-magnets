/** Additive OCEAN schema, created at boot like `riasec_lead_results`.
 * Deliberately independent of server/db and all application initialization. */
export const OCEAN_RESULT_SCHEMA = `
CREATE TABLE IF NOT EXISTS ocean_lead_results (
  id uuid PRIMARY KEY,
  ip_hash text NOT NULL,
  answers jsonb NOT NULL,
  report jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  claimed_user_id varchar REFERENCES users(id) ON DELETE CASCADE,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
)`;

export const oceanResultSchemaStatements = [
  OCEAN_RESULT_SCHEMA,
  "CREATE INDEX IF NOT EXISTS ocean_lead_results_owner_latest_idx ON ocean_lead_results (claimed_user_id, created_at DESC, id DESC)",
  "CREATE INDEX IF NOT EXISTS ocean_lead_results_expiry_idx ON ocean_lead_results (expires_at) WHERE claimed_user_id IS NULL",
] as const;

/** An anonymous result is kept one day, like the RIASEC receipt; a claimed one stays. */
export const OCEAN_RESULT_TTL_MS = 24 * 60 * 60 * 1000;
