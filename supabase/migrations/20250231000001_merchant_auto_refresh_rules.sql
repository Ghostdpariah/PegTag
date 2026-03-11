-- Auto-refresh rules: protect merchants from rate drift without manual updates.
-- Only unlocked tags (validity not started) are refreshed.
ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS auto_refresh_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS auto_refresh_threshold_pct numeric(5,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS auto_refresh_schedule_utc time DEFAULT NULL;

COMMENT ON COLUMN merchants.auto_refresh_enabled IS 'When true, cron may refresh this merchant''s unlocked ACTIVE locks per rules.';
COMMENT ON COLUMN merchants.auto_refresh_threshold_pct IS 'If set, refresh when rate moves >= this % (e.g. 0.5 = 0.5%). Only for locks no buyer has locked.';
COMMENT ON COLUMN merchants.auto_refresh_schedule_utc IS 'If set (e.g. 09:00), refresh all eligible locks at this time daily in Nigerian time (WAT).';
