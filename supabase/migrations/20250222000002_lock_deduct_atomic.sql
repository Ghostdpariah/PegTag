-- atomic_create_lock: Remove credit deduction. Only create the price_locks row.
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
  v_merchant_exists boolean;
  v_valid_until timestamptz;
BEGIN
  SELECT EXISTS(SELECT 1 FROM merchants WHERE id = p_merchant_id) INTO v_merchant_exists;
  IF NOT v_merchant_exists THEN
    RETURN jsonb_build_object('success', false, 'message', 'MERCHANT_NOT_FOUND');
  END IF;

  -- Sentinel: validity starts when buyer opens verify link (shows intent)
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
