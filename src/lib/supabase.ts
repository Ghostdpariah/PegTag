import { createBrowserClient } from "@supabase/ssr";

// CTO NOTE: This is now a function, not a static variable.
// This ensures the client is instantiated fresh with the correct browser cookies
// to prevent "Auth Amnesia" (getting logged out on refresh).

export const createClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "CRITICAL ERROR: Supabase environment variables are missing! Check your .env.local file.",
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
};
