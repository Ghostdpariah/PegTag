-- Phase 1: Short store description for /s/[slug] (store page).
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS store_blurb text;

COMMENT ON COLUMN merchants.store_blurb IS 'Short store description shown on public store page (/s/[slug]). Optional.';
