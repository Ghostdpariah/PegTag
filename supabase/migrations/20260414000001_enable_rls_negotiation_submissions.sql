-- Enable RLS on negotiation_submissions to satisfy Supabase security checks.
-- This table is written/read via server actions using service_role.
-- Intentionally no anon/auth policies are added.
ALTER TABLE IF EXISTS negotiation_submissions ENABLE ROW LEVEL SECURITY;
