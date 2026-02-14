// src/components/SiteHeader.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { HeaderSwitcher } from "@/components/HeaderSwitcher";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function SiteHeader() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: merchant } = user
    ? await supabaseAdmin
        .from("merchants")
        .select("subscription_tier")
        .eq("id", user.id)
        .single()
    : { data: null };

  return <HeaderSwitcher user={user} merchant={merchant} />;
}
