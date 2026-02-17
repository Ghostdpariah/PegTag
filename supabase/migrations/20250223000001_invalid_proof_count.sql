-- Track INVALID_PROOF rejections per merchant for abuse detection (medium approach).
-- Used in rejectManualProofAction to cap no-penalty claims via ratio check.
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS invalid_proof_rejections_count int NOT NULL DEFAULT 0;

COMMENT ON COLUMN merchants.invalid_proof_rejections_count IS 'Rejections marked as INVALID_PROOF (buyer fake proof). Used for ratio-based abuse check.';
