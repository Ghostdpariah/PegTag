-- =============================================================================
-- PegTag: Full Database Reset + Fresh Schema
-- Run this in Supabase Dashboard > SQL Editor to drop old tables and apply
-- the complete current schema. ALL DATA WILL BE LOST.
-- =============================================================================

BEGIN;

-- 1. Drop trigger (must run before dropping merchants)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Drop tables in reverse dependency order
DROP TABLE IF EXISTS lock_events CASCADE;
DROP TABLE IF EXISTS proof_hashes CASCADE;
DROP TABLE IF EXISTS integrity_history CASCADE;
DROP TABLE IF EXISTS daily_snapshots CASCADE;
DROP TABLE IF EXISTS price_locks CASCADE;
DROP TABLE IF EXISTS tags CASCADE;
DROP TABLE IF EXISTS merchants CASCADE;
DROP TABLE IF EXISTS exchange_rates CASCADE;

-- 3. Drop functions
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS atomic_create_lock(text, text, uuid, numeric, numeric, int, int) CASCADE;
DROP FUNCTION IF EXISTS increment(uuid, text, text, int) CASCADE;

COMMIT;

-- =============================================================================
-- Now run the full schema below (or run migrations 000... and 20250213/14...)
-- =============================================================================
