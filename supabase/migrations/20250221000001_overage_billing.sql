-- Overage billing: Starter (₦150/lock), Growth (₦100/lock) when exceeding monthly limit.
-- Free tier: no overage, blocks at limit. Business: no overage fee (negotiated).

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
  v_valid_until timestamptz;
  v_overage_fee numeric := 0;
BEGIN
  SELECT lock_credits, subscription_tier, monthly_locks_used
  INTO v_credits, v_tier, v_used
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
    -- Free: no overage, block at limit
    IF v_credits <= 0 THEN
      RETURN jsonb_build_object('success', false, 'message', 'LIMIT_REACHED');
    END IF;
    UPDATE merchants SET lock_credits = lock_credits - 1 WHERE id = p_merchant_id;
  ELSE
    -- Paid: allow overage, charge per tier
    IF v_used >= v_limit THEN
      v_overage_fee := CASE v_tier
        WHEN 'starter' THEN 150
        WHEN 'growth' THEN 100
        ELSE 0
      END;
    END IF;
    UPDATE merchants
    SET monthly_locks_used = monthly_locks_used + 1,
        overage_bill = overage_bill + v_overage_fee
    WHERE id = p_merchant_id;
  END IF;

  v_valid_until := '2099-12-31 23:59:59+00'::timestamptz;

  INSERT INTO price_locks (
    id, tag_id, merchant_id, status, payment_method,
    final_price, fx_rate_snapshot, risk_score_snapshot, valid_until, validity_minutes
  ) VALUES (
    p_lock_id, p_tag_id, p_merchant_id, 'ACTIVE', 'MANUAL',
    p_final_price, p_fx_rate, p_risk_score, v_valid_until, p_validity_mins
  );

  RETURN jsonb_build_object('success', true);
END;
$$;
