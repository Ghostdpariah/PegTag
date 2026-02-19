-- Buyer email for negotiations: we notify them when merchant accepts or rejects.
ALTER TABLE price_negotiations ADD COLUMN IF NOT EXISTS buyer_email text;

COMMENT ON COLUMN price_negotiations.buyer_email IS 'Buyer email for negotiation notifications. Required when buyer submits a price request.';
