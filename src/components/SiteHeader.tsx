// src/components/SiteHeader.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Navbar } from "@/components/landing/Navbar";
import { DashboardHeader } from "@/components/DashboardHeader";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function SiteHeader() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  // 1. Check Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 2. GUEST: Show Marketing Navbar
  if (!user) {
    return <Navbar />;
  }

  // 3. USER: Fetch Merchant Data for Tier badge
  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("subscription_tier")
    .eq("id", user.id)
    .single();

  // 4. USER: Show Dashboard Header
  return <DashboardHeader user={user} merchant={merchant} />;
}
