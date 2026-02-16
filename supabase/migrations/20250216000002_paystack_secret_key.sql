-- Add paystack_secret_key for merchant-level Paystack (encrypted at rest by app layer)
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS paystack_secret_key_encrypted text;

COMMENT ON COLUMN merchants.paystack_secret_key_encrypted IS 'Encrypted Paystack secret key for webhook verification; app encrypts before save.';
