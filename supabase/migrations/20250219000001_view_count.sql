-- Add view_count to price_locks and increment on VIEW event.
ALTER TABLE price_locks ADD COLUMN IF NOT EXISTS view_count int NOT NULL DEFAULT 0;

COMMENT ON COLUMN price_locks.view_count IS 'Number of times the verify page was opened for this lock (buyer interest).';

CREATE OR REPLACE FUNCTION increment_lock_view_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.event_type = 'VIEW' THEN
    UPDATE price_locks SET view_count = view_count + 1 WHERE id = NEW.lock_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lock_events_view_increment ON lock_events;
CREATE TRIGGER trg_lock_events_view_increment
  AFTER INSERT ON lock_events
  FOR EACH ROW
  EXECUTE FUNCTION increment_lock_view_count();
