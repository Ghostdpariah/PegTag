-- Security audit log for forensics (auth failures, denied actions, blocked requests)
CREATE TABLE IF NOT EXISTS security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  user_id uuid,
  resource text,
  outcome text NOT NULL CHECK (outcome IN ('denied', 'failed', 'blocked')),
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_events_type ON security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_user ON security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_created ON security_events(created_at DESC);

-- Only service role can insert; no RLS read for regular users (admin-only)
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role only" ON security_events FOR ALL USING (false);
