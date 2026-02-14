-- Add buffer_bps and status to exchange_rates for oracle cache
ALTER TABLE exchange_rates ADD COLUMN IF NOT EXISTS buffer_bps int DEFAULT 150;
ALTER TABLE exchange_rates ADD COLUMN IF NOT EXISTS status text;
CREATE UNIQUE INDEX IF NOT EXISTS exchange_rates_currency_key ON exchange_rates(currency);
