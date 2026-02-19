-- Price negotiation (Option C): merchant chooses negotiable vs non-negotiable per tag.
-- Buyers can request a different price only when negotiable.

-- 1. Add price_negotiable to price_locks (set by merchant when creating tag)
ALTER TABLE price_locks ADD COLUMN IF NOT EXISTS price_negotiable boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN price_locks.price_negotiable IS 'If true, buyer can request a different price before locking. If false, only lock-and-pay.';

-- 2. Price negotiation requests (buyer proposes → merchant accepts/rejects)
CREATE TABLE IF NOT EXISTS price_negotiations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lock_id text NOT NULL REFERENCES price_locks(id) ON DELETE CASCADE,
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  proposed_price numeric NOT NULL CHECK (proposed_price > 0),
  note text,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
  created_at timestamptz DEFAULT now(),
  responded_at timestamptz,
  UNIQUE(lock_id)
);

CREATE INDEX IF NOT EXISTS idx_price_negotiations_merchant ON price_negotiations(merchant_id);
CREATE INDEX IF NOT EXISTS idx_price_negotiations_lock ON price_negotiations(lock_id);
CREATE INDEX IF NOT EXISTS idx_price_negotiations_status ON price_negotiations(status);

COMMENT ON TABLE price_negotiations IS 'Buyer price requests. One active request per lock. Merchant accepts (updates lock price) or rejects.';

-- RLS: merchants can read their own rows.
ALTER TABLE price_negotiations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Merchants can read own price_negotiations"
  ON price_negotiations FOR SELECT
  USING (auth.uid() = merchant_id);

-- Service role (admin) can insert/update/delete for server actions.
