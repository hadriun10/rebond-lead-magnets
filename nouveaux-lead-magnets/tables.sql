-- Quatre nouveaux lead magnets : tables créées au démarrage par le code (rejouable, aucune table existante modifiée).
-- Ce fichier reprend le même SQL, pour le compte rendu « à refaire dans la base principale ».
-- Ne pas l'exécuter en production sans l'accord d'Hadrien.

-- Diagnostic de recherche d'emploi (server/services/diagnosticLeadStore.ts)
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
);
CREATE INDEX IF NOT EXISTS diagnostic_lead_results_expiry_idx ON diagnostic_lead_results (expires_at) WHERE claimed_user_id IS NULL;
CREATE INDEX IF NOT EXISTS diagnostic_lead_results_owner_idx ON diagnostic_lead_results (claimed_user_id, created_at DESC) WHERE claimed_user_id IS NOT NULL;

-- Test OCEAN (server/services/oceanResultSchema.ts)
CREATE TABLE IF NOT EXISTS ocean_lead_results (
  id uuid PRIMARY KEY,
  ip_hash text NOT NULL,
  answers jsonb NOT NULL,
  report jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  claimed_user_id varchar REFERENCES users(id) ON DELETE CASCADE,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ocean_lead_results_owner_latest_idx ON ocean_lead_results (claimed_user_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS ocean_lead_results_expiry_idx ON ocean_lead_results (expires_at) WHERE claimed_user_id IS NULL;

-- Partir ou rester (server/services/leaveLeadStore.ts)
CREATE TABLE IF NOT EXISTS leave_lead_results (
  id uuid PRIMARY KEY,
  ip_hash text NOT NULL,
  answers jsonb NOT NULL,
  linkedin jsonb,
  expires_at timestamptz NOT NULL,
  claimed_user_id varchar REFERENCES users(id) ON DELETE CASCADE,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leave_lead_results_expiry_idx ON leave_lead_results (expires_at) WHERE claimed_user_id IS NULL;
CREATE INDEX IF NOT EXISTS leave_lead_results_owner_idx ON leave_lead_results (claimed_user_id, created_at DESC) WHERE claimed_user_id IS NOT NULL;

-- Offres pour ma carrière (server/services/offersLeadStore.ts)
CREATE TABLE IF NOT EXISTS offers_lead_results (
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
);
CREATE INDEX IF NOT EXISTS offers_lead_results_expiry_idx ON offers_lead_results (expires_at) WHERE claimed_user_id IS NULL;
CREATE INDEX IF NOT EXISTS offers_lead_results_owner_idx ON offers_lead_results (claimed_user_id, created_at DESC) WHERE claimed_user_id IS NOT NULL;

-- Écriture dans une table existante : quand un résultat OCEAN est rattaché à un compte, ses cinq scores
-- sont enregistrés dans user_personality_traits (aucune colonne ajoutée), voir server/services/oceanResults.ts.
