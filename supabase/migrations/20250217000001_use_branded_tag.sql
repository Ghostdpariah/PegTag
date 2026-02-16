-- Per-tag branding choice: Starter/Growth/Business can choose branded or PegTag per lock.
-- use_branded_tag = true: show merchant logo/name (branded)
-- use_branded_tag = false: show PegTag branding
ALTER TABLE price_locks
  ADD COLUMN IF NOT EXISTS use_branded_tag boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN price_locks.use_branded_tag IS 'True = show merchant branding; False = show PegTag branding. Starter+ only.';
