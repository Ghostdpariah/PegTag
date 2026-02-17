-- Validity countdown starts when buyer opens verify page (first intent), not at lock creation.
-- Adds validity_minutes and defers valid_until until first visit.

ALTER TABLE price_locks
  ADD COLUMN IF NOT EXISTS validity_minutes int;

COMMENT ON COLUMN price_locks.validity_minutes IS 'Duration in minutes once buyer opens link. valid_until set on first visit.';
