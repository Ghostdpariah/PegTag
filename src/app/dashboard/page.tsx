// src/app/dashboard/page.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardClient from "./client";
import { type PegTagData, mapDatabaseToPegTag, VOLATILITY_THRESHOLD_PCT } from "@/lib/pegtag";
import { type SubscriptionTier } from "@/lib/tiers";
import { getDashboardMetrics, getDashboardTrends } from "@/lib/dashboard-metrics";
import { fetchLiveRate } from "@/lib/pricing";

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

  // 4. Transform Data (normalize tags: Supabase join can return object or array)
  const formattedTags: PegTagData[] = (rawLocks || [])
    .filter((lock) => lock.tags)
    .map((lock) => {
      const tag = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
      return tag ? mapDatabaseToPegTag(lock, tag) : null;
    })
    .filter((t): t is PegTagData => t != null);

  // 4a. Current oracle rates for volatility (active tags only)
  const activeLocks = (rawLocks || []).filter(
    (l: { status: string; tags?: { peg_currency?: string } }) =>
      l.status === "ACTIVE" && l.tags?.peg_currency && l.tags.peg_currency !== "NGN",
  );
  const uniqueCurrencies = [...new Set(activeLocks.map((l: { tags?: { peg_currency?: string } }) => l.tags?.peg_currency).filter(Boolean))] as string[];
  const currentRatesByCurrency: Record<string, number> = {};
  await Promise.all(
    uniqueCurrencies.map(async (c) => {
      const { rate } = await fetchLiveRate(c);
      currentRatesByCurrency[c] = rate;
    }),
  );
  const getVolatilityPct = (snapshot: number, current: number) =>
    snapshot > 0 && current > 0 ? (Math.abs(current - snapshot) / snapshot) * 100 : 0;
  const staleRateCount = activeLocks.filter(
    (l: { fx_rate_snapshot: number; tags?: { peg_currency?: string } }) =>
      l.tags?.peg_currency != null &&
      getVolatilityPct(l.fx_rate_snapshot, currentRatesByCurrency[l.tags.peg_currency] ?? 0) >= VOLATILITY_THRESHOLD_PCT,
  ).length;

  // 4b. Fetch recent in-app notifications (buyer locked, etc.)
  let notifications: Array<{ id: string; type: string; lock_id: string; product_name: string | null; final_price: number | null; created_at: string }> = [];
  try {
    const { data, error } = await supabase
      .from("merchant_notifications")
      .select("id, type, lock_id, product_name, final_price, created_at")
      .eq("merchant_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    if (!error) notifications = data ?? [];
  } catch {
    // Table may not exist before migration
  }

  // 4c. Fetch pending price negotiation requests
  let priceRequests: Array<{
    id: string;
    lock_id: string;
    proposed_price: number;
    note: string | null;
    product_name: string | null;
    created_at: string;
  }> = [];
  try {
    const { data, error } = await supabase
      .from("price_negotiations")
      .select("id, lock_id, proposed_price, note, created_at")
      .eq("merchant_id", user.id)
      .eq("status", "PENDING")
      .order("created_at", { ascending: false });
    if (!error && data?.length) {
      const lockIds = [...new Set(data.map((r) => r.lock_id))];
      const { data: locks } = await supabase
        .from("price_locks")
        .select("id, tags(product_name)")
        .in("id", lockIds);
      const productByLock: Record<string, string | null> = {};
      for (const l of locks ?? []) {
        const tag = Array.isArray(l.tags) ? l.tags[0] : l.tags;
        productByLock[l.id] = (tag as { product_name?: string } | null)?.product_name ?? null;
      }
      priceRequests = (data ?? []).map((r) => ({
        ...r,
        product_name: productByLock[r.lock_id] ?? null,
      }));
    }
  } catch {
    // Table may not exist before migration
  }

  // 5. Fetch Dashboard Metrics and Trends
  let metrics: Awaited<ReturnType<typeof getDashboardMetrics>> | null = null;
  let trends: Awaited<ReturnType<typeof getDashboardTrends>> = [];
  try {
    const [metricsRes, trendsRes] = await Promise.all([
      getDashboardMetrics(user.id),
      getDashboardTrends(user.id),
    ]);
    metrics = metricsRes;
    trends = trendsRes ?? [];
  } catch {
    metrics = metrics ?? {
      manualDisputeRate: 0,
      disputesAwayFromRestricted: 0,
      estimatedMonthlySavings: 0,
      affiliateRevenuePotential: 0,
      revenueProtected: 0,
      conversionPremium: 0,
      manualPaidCount: 0,
      paystackPaidCount: 0,
      successRate: 100,
      disputeRate: 0,
      totalCreated: 0,
      convertingCount: 0,
      nonConvertingCount: 0,
      conversionRate: 0,
      totalViews: 0,
    };
  }

  // 6. Default Data Fallback
  const safeMetrics = metrics ?? {
    manualDisputeRate: 0,
    disputesAwayFromRestricted: 0,
    estimatedMonthlySavings: 0,
    affiliateRevenuePotential: 0,
    revenueProtected: 0,
    conversionPremium: 0,
    manualPaidCount: 0,
    paystackPaidCount: 0,
    successRate: 100,
    disputeRate: 0,
    totalCreated: 0,
    convertingCount: 0,
    nonConvertingCount: 0,
    conversionRate: 0,
    totalViews: 0,
  };
  const safeMerchantData = merchant || {
    id: user.id,
    integrity_status: "GOOD",
    trust_score: 100,
    lock_credits: 5,
    subscription_tier: "free" as SubscriptionTier,
    monthly_locks_used: 0,
    overage_bill: 0,
    manual_proofs_count: 0,
    manual_disputes_count: 0,
    paystack_success_count: 0,
    brand_color: "#ea580c",
    logo_url: null,
    paystack_public_key: null,
    bank_name: null,
    bank_account_number: null,
    bank_account_name: null,
    business_name: null,
    profile_slug: null,
    contact_whatsapp: null,
    store_blurb: null,
  };

  return (
    <DashboardClient
      tags={formattedTags}
      merchantData={safeMerchantData}
      metrics={safeMetrics}
      trends={trends}
      currentRatesByCurrency={currentRatesByCurrency}
      staleRateCount={staleRateCount}
      userEmail={user.email || ""}
      notifications={notifications || []}
      priceRequests={priceRequests}
    />
  );
}
