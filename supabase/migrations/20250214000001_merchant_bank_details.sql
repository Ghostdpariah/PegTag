-- Bank account details for Free Tier manual payments
-- Merchants on Free tier can configure bank details shown to buyers on the verify/tag page
-- Starter+ use Paystack and do not need bank details displayed

ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS bank_name text,
  ADD COLUMN IF NOT EXISTS bank_account_number text,
  ADD COLUMN IF NOT EXISTS bank_account_name text;

COMMENT ON COLUMN merchants.bank_name IS 'Bank name for manual transfers (Free tier only)';
COMMENT ON COLUMN merchants.bank_account_number IS 'Account number for manual transfers (Free tier only)';
COMMENT ON COLUMN merchants.bank_account_name IS 'Account holder name for manual transfers (Free tier only)';
