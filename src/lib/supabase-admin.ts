import { createClient } from "@supabase/supabase-js";

// CTO NOTE: Fail fast if environment variables are missing.
// This prevents hours of debugging "why is the DB connection undefined?"
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    "CRITICAL ERROR: Supabase environment variables are missing. Check .env.local or Vercel settings.",
  );
}

// CRITICAL: This uses the SERVICE ROLE KEY.
// It bypasses Row Level Security (RLS).
// NEVER import this file in 'use client' components.
export const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);
