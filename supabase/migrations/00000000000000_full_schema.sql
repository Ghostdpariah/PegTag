-- =============================================================================
-- PegTag Full Database Schema
-- Run this on a fresh Supabase project to wire the entire application.
-- Order matters: auth.users exists by default; merchants references it.
--
-- Required env (add to .env.local):
--   NEXT_PUBLIC_PAYSTACK_AFFILIATE_LINK  - Link Paystack button (Starter tier)
--   NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY      - Paystack public key
--   PAYSTACK_SECRET_KEY                  - Paystack secret key
--
-- Storage buckets (create in Supabase Dashboard): logos, proofs, product-images (public for store page)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. MERCHANTS (Layer 1: Merchant Intelligence)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS merchants (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  business_name text,
  paystack_public_key text,
  paystack_secret_key_encrypted text,
  subscription_tier text NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free','starter','growth','business')),
  integrity_status text NOT NULL DEFAULT 'GOOD' CHECK (integrity_status IN ('GOOD','WARNING','RESTRICTED')),
  trust_score numeric NOT NULL DEFAULT 100 CHECK (trust_score >= 0 AND trust_score <= 100),
  lock_credits int NOT NULL DEFAULT 5,
  monthly_locks_used int NOT NULL DEFAULT 0,
  overage_bill numeric NOT NULL DEFAULT 0,
  manual_proofs_count int NOT NULL DEFAULT 0,
  manual_disputes_count int NOT NULL DEFAULT 0,
  paystack_success_count int NOT NULL DEFAULT 0,
  restricted_at timestamptz,
  billing_cycle_reset timestamptz,
  brand_color text DEFAULT '#ea580c',
  logo_url text,
  bank_name text,
  bank_account_number text,
  bank_account_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

COMMENT ON TABLE merchants IS 'Merchant intelligence layer; one row per user';
COMMENT ON COLUMN merchants.bank_name IS 'Bank name for manual transfers (Free/Starter tiers)';
COMMENT ON COLUMN merchants.bank_account_number IS 'Account number for manual transfers';
COMMENT ON COLUMN merchants.bank_account_name IS 'Account holder name for manual transfers';

-- -----------------------------------------------------------------------------
-- 2. TAGS (Layer 2: Assets - product templates)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tags (
  id text PRIMARY KEY,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  product_name text NOT NULL,
  input_cost numeric NOT NULL,
  margin numeric NOT NULL,
  peg_currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tags_merchant ON tags(merchant_id);

-- -----------------------------------------------------------------------------
-- 3. PRICE_LOCKS (Layer 2: Liabilities - active locks)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS price_locks (
  id text PRIMARY KEY,
  tag_id text NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PENDING_VERIFICATION','PAID','EXPIRED','DISPUTED','CANCELLED')),
  payment_method text NOT NULL DEFAULT 'MANUAL' CHECK (payment_method IN ('MANUAL','PAYSTACK')),
  final_price numeric NOT NULL,
  fx_rate_snapshot numeric NOT NULL,
  risk_score_snapshot int NOT NULL DEFAULT 10,
  valid_until timestamptz NOT NULL,
  proof_url text,
  includes_vat boolean NOT NULL DEFAULT false,
  use_branded_tag boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_price_locks_merchant ON price_locks(merchant_id);
CREATE INDEX IF NOT EXISTS idx_price_locks_status ON price_locks(status);
CREATE INDEX IF NOT EXISTS idx_price_locks_valid_until ON price_locks(valid_until);

-- Ensure column exists (handles DBs created before use_branded_tag was added)
ALTER TABLE price_locks ADD COLUMN IF NOT EXISTS use_branded_tag boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN price_locks.payment_method IS 'MANUAL = bank transfer; PAYSTACK = automated';
COMMENT ON COLUMN price_locks.includes_vat IS 'True = Nigeria VAT 7.5% inclusive';
COMMENT ON COLUMN price_locks.use_branded_tag IS 'True = show merchant branding; False = PegTag branding. Starter+ only.';

-- -----------------------------------------------------------------------------
-- 4. LOCK_EVENTS (Layer 4: Immutable audit trail)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lock_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lock_id text NOT NULL REFERENCES price_locks(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lock_events_lock ON lock_events(lock_id);
CREATE INDEX IF NOT EXISTS idx_lock_events_type ON lock_events(event_type);

-- -----------------------------------------------------------------------------
-- 5. PROOF_HASHES (Anti-griefing: prevent duplicate proof reuse)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS proof_hashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_hash text NOT NULL UNIQUE,
  lock_id text NOT NULL REFERENCES price_locks(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_proof_hashes_hash ON proof_hashes(file_hash);

-- -----------------------------------------------------------------------------
-- 6. INTEGRITY_HISTORY (Status change audit)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS integrity_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  previous_status text NOT NULL,
  new_status text NOT NULL,
  reason text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_integrity_history_merchant ON integrity_history(merchant_id);

-- -----------------------------------------------------------------------------
-- 7. DAILY_SNAPSHOTS (Analytics)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  snapshot_date date NOT NULL,
  locks_created int NOT NULL DEFAULT 0,
  locks_paid int NOT NULL DEFAULT 0,
  revenue_protected bigint NOT NULL DEFAULT 0,
  manual_paid_count int NOT NULL DEFAULT 0,
  paystack_paid_count int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(merchant_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_snapshots_merchant_date ON daily_snapshots(merchant_id, snapshot_date DESC);

-- -----------------------------------------------------------------------------
-- 8. EXCHANGE_RATES (Oracle / FX)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  currency text NOT NULL UNIQUE,
  rate numeric NOT NULL,
  buffer_bps int DEFAULT 150,
  status text,
  source text,
  updated_at timestamptz DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- RPC: atomic_create_lock (creates lock + deducts credit atomically)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION atomic_create_lock(
  p_lock_id text,
  p_tag_id text,
  p_merchant_id uuid,
  p_final_price numeric,
  p_fx_rate numeric,
  p_risk_score int,
  p_validity_mins int
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_credits int;
  v_tier text;
  v_limit int;
  v_used int;
BEGIN
  -- Get merchant credits and tier
  SELECT lock_credits, subscription_tier, monthly_locks_used
  INTO v_credits, v_tier, v_used
  FROM merchants WHERE id = p_merchant_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'MERCHANT_NOT_FOUND');
  END IF;

  -- Tier limits: free=5, starter=50, growth=250, business=999999
  v_limit := CASE v_tier
    WHEN 'free' THEN 5
    WHEN 'starter' THEN 50
    WHEN 'growth' THEN 250
    WHEN 'business' THEN 999999
    ELSE 5
  END;

  IF v_tier = 'free' THEN
    IF v_credits <= 0 THEN
      RETURN jsonb_build_object('success', false, 'message', 'LIMIT_REACHED');
    END IF;
    UPDATE merchants SET lock_credits = lock_credits - 1 WHERE id = p_merchant_id;
  ELSE
    IF v_used >= v_limit THEN
      RETURN jsonb_build_object('success', false, 'message', 'LIMIT_REACHED');
    END IF;
    UPDATE merchants SET monthly_locks_used = monthly_locks_used + 1 WHERE id = p_merchant_id;
  END IF;

  INSERT INTO price_locks (
    id, tag_id, merchant_id, status, payment_method,
    final_price, fx_rate_snapshot, risk_score_snapshot, valid_until
  ) VALUES (
    p_lock_id, p_tag_id, p_merchant_id, 'ACTIVE', 'MANUAL',
    p_final_price, p_fx_rate, p_risk_score,
    now() + (p_validity_mins || ' minutes')::interval
  );

  RETURN jsonb_build_object('success', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- RPC: increment (generic counter for paystack_success_count, lock_credits, etc.)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION increment(
  row_id uuid,
  table_name text,
  field_name text,
  x int DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  EXECUTE format(
    'UPDATE %I SET %I = COALESCE(%I, 0) + $1 WHERE id = $2',
    table_name, field_name, field_name
  ) USING x, row_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE lock_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE proof_hashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrity_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own merchant" ON merchants FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own merchant" ON merchants FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own merchant" ON merchants FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can manage own tags" ON tags FOR ALL USING (auth.uid() = merchant_id);
CREATE POLICY "Users can manage own locks" ON price_locks FOR ALL USING (auth.uid() = merchant_id);
CREATE POLICY "Users can read own lock events" ON lock_events FOR SELECT USING (
  EXISTS (SELECT 1 FROM price_locks WHERE id = lock_id AND merchant_id = auth.uid())
);
CREATE POLICY "Users can read own integrity history" ON integrity_history FOR SELECT USING (auth.uid() = merchant_id);
CREATE POLICY "Merchants can read own snapshots" ON daily_snapshots FOR SELECT USING (auth.uid() = merchant_id);

-- proof_hashes: no direct user access (server-only)
CREATE POLICY "Service role only proof_hashes" ON proof_hashes FOR ALL USING (false);

-- -----------------------------------------------------------------------------
-- Trigger: Create merchant row on signup
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO merchants (id, email)
  VALUES (new.id, new.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- -----------------------------------------------------------------------------
-- Storage: logos, proofs (create via Supabase Dashboard or API)
-- Bucket 'logos' - for merchant logos
-- Bucket 'proofs' - for receipt uploads
-- -----------------------------------------------------------------------------
