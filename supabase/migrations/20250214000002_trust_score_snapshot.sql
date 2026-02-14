-- Add trust_score_snapshot to price_locks (merchant trust at lock creation)
ALTER TABLE price_locks
  ADD COLUMN IF NOT EXISTS trust_score_snapshot numeric DEFAULT 100;

COMMENT ON COLUMN price_locks.trust_score_snapshot IS 'Merchant trust score at lock creation (0–100)';

-- Update atomic_create_lock to snapshot trust_score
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
  v_trust_score numeric;
BEGIN
  SELECT lock_credits, subscription_tier, monthly_locks_used, COALESCE(trust_score, 100)
  INTO v_credits, v_tier, v_used, v_trust_score
  FROM merchants WHERE id = p_merchant_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'MERCHANT_NOT_FOUND');
  END IF;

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
    final_price, fx_rate_snapshot, risk_score_snapshot, trust_score_snapshot, valid_until
  ) VALUES (
    p_lock_id, p_tag_id, p_merchant_id, 'ACTIVE', 'MANUAL',
    p_final_price, p_fx_rate, p_risk_score, v_trust_score,
    now() + (p_validity_mins || ' minutes')::interval
  );

  RETURN jsonb_build_object('success', true);
END;
$$;
