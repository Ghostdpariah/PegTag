-- Rate limit: track negotiation submissions per lock to prevent spam.
CREATE TABLE IF NOT EXISTS negotiation_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lock_id text NOT NULL REFERENCES price_locks(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_negotiation_submissions_lock_created ON negotiation_submissions(lock_id, created_at DESC);

COMMENT ON TABLE negotiation_submissions IS 'Tracks negotiation attempts per lock for rate limiting (e.g. 5 per hour).';
