-- Layer 1: daily_snapshots table for Analytics Engine
-- Run in Supabase SQL Editor or via: supabase db push
-- Note: If merchants.id references auth.users(id), use auth.users. Else adjust FK.

CREATE TABLE IF NOT EXISTS daily_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL,
  snapshot_date date NOT NULL,
  locks_created int NOT NULL DEFAULT 0,
  locks_paid int NOT NULL DEFAULT 0,
  revenue_protected bigint NOT NULL DEFAULT 0,
  manual_paid_count int NOT NULL DEFAULT 0,
  paystack_paid_count int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(merchant_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_snapshots_merchant_date 
  ON daily_snapshots(merchant_id, snapshot_date DESC);

-- RLS: Merchants can read their own snapshots
ALTER TABLE daily_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Merchants can read own snapshots" ON daily_snapshots;
CREATE POLICY "Merchants can read own snapshots"
  ON daily_snapshots FOR SELECT
  USING (auth.uid() = merchant_id);

-- Service role can insert (for cron worker)
