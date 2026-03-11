-- B2B: VAT number and business address for invoices (from Brand Settings).
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS vat_number text,
  ADD COLUMN IF NOT EXISTS business_address text;

COMMENT ON COLUMN merchants.vat_number IS 'FIRS VAT/TIN for B2B invoices. Optional; set in Brand Settings.';
COMMENT ON COLUMN merchants.business_address IS 'Business address for invoices. Optional; set in Brand Settings.';
