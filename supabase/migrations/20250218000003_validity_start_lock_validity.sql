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