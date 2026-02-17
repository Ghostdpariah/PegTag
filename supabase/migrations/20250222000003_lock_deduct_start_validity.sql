-- start_lock_validity: Deduct lock credit when buyer shows intent (starts validity)
CREATE OR REPLACE FUNCTION start_lock_validity(p_lock_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row price_locks%ROWTYPE;
  v_credits int;
  v_tier text;
  v_limit int;
  v_used int;
  v_overage_fee numeric := 0;
  v_updated boolean;
BEGIN
  SELECT * INTO v_row FROM price_locks WHERE id = p_lock_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'LOCK_NOT_FOUND');
  END IF;

  -- Already started: valid_until is no longer sentinel
  IF v_row.validity_minutes IS NULL OR v_row.valid_until < now() + interval '1 year' THEN
    RETURN jsonb_build_object('success', true, 'started', false);
  END IF;

  -- Deduct credit (same logic as before, but on buyer intent)
  SELECT lock_credits, subscription_tier, monthly_locks_used
  INTO v_credits, v_tier, v_used
  FROM merchants WHERE id = v_row.merchant_id;

  v_limit := CASE v_tier
    WHEN 'free' THEN 5
    WHEN 'starter' THEN 50
    WHEN 'growth' THEN 250
    WHEN 'business' THEN 999999
    ELSE 5
  END;

  IF v_tier = 'free' THEN
    UPDATE merchants SET lock_credits = lock_credits - 1
    WHERE id = v_row.merchant_id AND lock_credits > 0;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'message', 'LIMIT_REACHED', 'started', false);
    END IF;
  ELSE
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
    WHERE id = v_row.merchant_id;
  END IF;

  -- Start validity (atomic: only we can update while valid_until is sentinel)
  UPDATE price_locks
  SET valid_until = now() + (v_row.validity_minutes || ' minutes')::interval
  WHERE id = p_lock_id AND valid_until > now() + interval '1 year';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF NOT v_updated THEN
    -- Race: another buyer already started. Refund the credit we just deducted.
    IF v_tier = 'free' THEN
      UPDATE merchants SET lock_credits = lock_credits + 1 WHERE id = v_row.merchant_id;
    ELSE
      UPDATE merchants
      SET monthly_locks_used = monthly_locks_used - 1,
          overage_bill = GREATEST(0, overage_bill - v_overage_fee)
      WHERE id = v_row.merchant_id;
    END IF;
    RETURN jsonb_build_object('success', true, 'started', false);
  END IF;

  RETURN jsonb_build_object('success', true, 'started', true);
END;
$$;
