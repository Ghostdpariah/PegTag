import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardClient from "./client";
import { PegTagData } from "@/lib/pegtag";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
      },
    },
  );

  // 1. Get User
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  // 2. Fetch Tags
  const { data: rawTags, error } = await supabase
    .from("price_locks")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Dashboard Fetch Error:", error);
  }

  // 3. CHECK USER TIER
  const { data: userLimit } = await supabaseAdmin
    .from("user_limits")
    .select("tier")
    .eq("user_id", user.id)
    .single();

  const tier = userLimit?.tier || "free";

  // ✅ Logic: Both Pro and Influencer get "Pro Features" (isPro = true)
  const isPro = tier === "pro" || tier === "influencer";

  // 4. Transform Data
  const formattedTags: PegTagData[] = (rawTags || []).map((t) => ({
    id: t.id,
    productName: t.product_name,
    finalPrice: t.final_price,
    costInput: t.input_cost,
    margin: t.margin,
    pegCurrency: t.peg_currency,
    protectionMode: t.ui_mode,
    validUntil: t.valid_until,
    createdAt: t.created_at,
  }));

  // 5. Render Client Component
  // ✅ PASS 'tier' PROP SO CLIENT KNOWS WHICH BADGE TO SHOW
  return (
    <DashboardClient
      tags={formattedTags}
      userEmail={user.email || ""}
      isPro={isPro}
      tier={tier}
    />
  );
}
