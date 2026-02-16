-- In-app notifications for merchants (e.g. buyer locked price)
CREATE TABLE IF NOT EXISTS merchant_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  lock_id text NOT NULL REFERENCES price_locks(id) ON DELETE CASCADE,
  product_name text,
  final_price numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_merchant_notifications_merchant_id ON merchant_notifications(merchant_id);
CREATE INDEX IF NOT EXISTS idx_merchant_notifications_created_at ON merchant_notifications(merchant_id, created_at DESC);

ALTER TABLE merchant_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Merchants can read own notifications"
  ON merchant_notifications FOR SELECT
  USING (auth.uid() = merchant_id);

CREATE POLICY "Merchants can update own notifications (mark read)"
  ON merchant_notifications FOR UPDATE
  USING (auth.uid() = merchant_id);

COMMENT ON TABLE merchant_notifications IS 'In-app activity feed (buyer locked, etc). Service role inserts; merchants read.';
