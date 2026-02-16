-- Validity countdown starts when buyer opens verify page (first intent), not at lock creation.
-- Adds validity_minutes and defers valid_until until first visit.

ALTER TABLE price_locks
  ADD COLUMN IF NOT EXISTS validity_minutes int;

COMMENT ON COLUMN price_locks.validity_minutes IS 'Duration in minutes once buyer opens link. valid_until set on first visit.';

-- Sentinel: valid_until in year 2099 means "not started"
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

  -- Valid until: sentinel (2099) = not started. Clock starts when buyer opens verify page.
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

-- Start validity when buyer first opens verify page (shows intent to pay)
CREATE OR REPLACE FUNCTION start_lock_validity(p_lock_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_validity_minutes int;
  v_valid_until timestamptz;
BEGIN
  SELECT validity_minutes, valid_until INTO v_validity_minutes, v_valid_until
  FROM price_locks WHERE id = p_lock_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'LOCK_NOT_FOUND');
  END IF;

  -- Only start if: validity_minutes set and valid_until is sentinel (far future)
  IF v_validity_minutes IS NULL OR v_valid_until < now() + interval '1 year' THEN
    RETURN jsonb_build_object('success', true, 'started', false);
  END IF;

  UPDATE price_locks
  SET valid_until = now() + (v_validity_minutes || ' minutes')::interval
  WHERE id = p_lock_id AND valid_until > now() + interval '1 year';

  RETURN jsonb_build_object('success', true, 'started', true);
END;
$$;
