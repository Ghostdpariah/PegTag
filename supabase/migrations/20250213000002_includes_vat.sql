-- Add includes_vat to price_locks (VAT Inclusive / Exclusive indicator for customer-facing tags)
-- Run in Supabase SQL Editor or via: supabase db push

ALTER TABLE price_locks
  ADD COLUMN IF NOT EXISTS includes_vat boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN price_locks.includes_vat IS 'True = price includes Nigeria VAT 7.5%; False = price excludes VAT';
