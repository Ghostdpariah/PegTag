// src/app/dashboard/page.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardClient from "./client";
import { type PegTagData, mapDatabaseToPegTag } from "@/lib/pegtag";
import { type SubscriptionTier } from "@/lib/tiers";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  // 1. Get User
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  // 2. FETCH MERCHANT INTELLIGENCE (Layer 1 Ledger)
  const { data: merchant, error: merchantError } = await supabase
    .from("merchants")
    .select("*") // Select ALL fields to ensure we get branding, tier, usage, etc.
    .eq("id", user.id)
    .single();

  if (merchantError && merchantError.code !== "PGRST116") {
    console.error("Merchant Fetch Error:", merchantError);
  }

  // 3. FETCH LIABILITIES JOINED WITH ASSETS
  const { data: rawLocks, error: locksError } = await supabase
    .from("price_locks")
    .select(
      `
      *,
      tags (
        product_name,
        input_cost,
        margin,
        peg_currency
      )
    `,
    )
    .eq("merchant_id", user.id)
    .order("created_at", { ascending: false });

  if (locksError) console.error("Dashboard Fetch Error:", locksError);

  // 4. Transform Data
  const formattedTags: PegTagData[] = (rawLocks || [])
    .filter((lock) => lock.tags)
    .map((lock) => mapDatabaseToPegTag(lock, lock.tags));

  // 5. Default Data Fallback
  const safeMerchantData = merchant || {
    id: user.id,
    integrity_status: "GOOD",
    trust_score: 100,
    lock_credits: 0,
    subscription_tier: "free" as SubscriptionTier,
    monthly_locks_used: 0,
    overage_bill: 0,
    manual_proofs_count: 0,
    manual_disputes_count: 0,
    paystack_success_count: 0,
    brand_color: "#ea580c",
    logo_url: null,
  };

  return (
    <DashboardClient
      tags={formattedTags}
      merchantData={safeMerchantData}
      userEmail={user.email || ""}
    />
  );
}
