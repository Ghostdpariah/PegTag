-- B2B: Quantity tiers for bulk/wholesale pricing. JSONB array: [{ "min_qty": 1, "max_qty": 9, "unit_price_peg": 1500 }, { "min_qty": 10, "max_qty": null, "unit_price_peg": 1425 }].
-- unit_price_peg is in tag's peg_currency; at lock creation we apply rate (and buffer if FX protected).
ALTER TABLE tags
  ADD COLUMN IF NOT EXISTS quantity_tiers jsonb DEFAULT NULL;

COMMENT ON COLUMN tags.quantity_tiers IS 'B2B bulk pricing: array of { min_qty, max_qty?, unit_price_peg }. Null = single price (no tiers).';

-- Lock stores quantity when created from a tiered tag (default 1).
ALTER TABLE price_locks
  ADD COLUMN IF NOT EXISTS quantity int NOT NULL DEFAULT 1;

COMMENT ON COLUMN price_locks.quantity IS 'Order quantity. Used with tag.quantity_tiers for tiered total.';
