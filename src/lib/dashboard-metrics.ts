"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";

export interface DashboardMetrics {
  manualDisputeRate: number;
  disputesAwayFromRestricted: number;
  estimatedMonthlySavings: number;
  affiliateRevenuePotential: number;
  revenueProtected: number;
  conversionPremium: number; // % Paystack vs Manual (audit only)
  manualPaidCount: number;
  paystackPaidCount: number;
  successRate: number; // % of resolved transactions that succeeded (paid)
  disputeRate: number; // % of resolved transactions that were disputed
  /** Conversion funnel: created vs paid vs non-converting */
  totalCreated: number;
  convertingCount: number; // PAID
  nonConvertingCount: number; // ACTIVE, EXPIRED, PENDING_VERIFICATION, DISPUTED, CANCELLED
  conversionRate: number; // convertingCount / totalCreated * 100
  /** Total verify page opens across all locks (Starter: views) */
  totalViews: number;
}

const SAVINGS_PER_DISPUTE_NAIRA = 2500; // Estimated time cost per manual dispute
// Scaling factor: approximate share of annual dispute cost attributed to a single month
const MONTHLY_SAVINGS_FACTOR = 0.12;

/**
 * Compute dashboard metrics for a merchant.
 */
export async function getDashboardMetrics(
  merchantId: string,
): Promise<DashboardMetrics> {
  const [
    merchantRes,
    paidLocksRes,
    highRiskPaidRes,
    allLocksRes,
    viewCountRes,
  ] = await Promise.all([
    supabaseAdmin
      .from("merchants")
      .select("manual_proofs_count, manual_disputes_count, integrity_status")
      .eq("id", merchantId)
      .single(),
    supabaseAdmin
      .from("price_locks")
      .select("payment_method, final_price, risk_score_snapshot")
      .eq("merchant_id", merchantId)
      .eq("status", "PAID"),
    supabaseAdmin
      .from("price_locks")
      .select("final_price")
      .eq("merchant_id", merchantId)
      .eq("status", "PAID")
      .gt("risk_score_snapshot", 30),
    supabaseAdmin
      .from("price_locks")
      .select("id, status, tags(id)")
      .eq("merchant_id", merchantId),
    supabaseAdmin
      .from("price_locks")
      .select("view_count")
      .eq("merchant_id", merchantId),
  ]);

  const merchant = merchantRes.data;
  // Only count locks with valid tags (aligns with tag list display)
  const allLocks = (allLocksRes.data || []).filter((l) => l.tags != null);
  const paidLocks = paidLocksRes.data || [];
  const highRiskPaid = highRiskPaidRes.data || [];

  const disputes = merchant?.manual_disputes_count ?? 0;
  const actualProofs = merchant?.manual_proofs_count ?? 0;
  // Display: actual rate (transparent). Enforcement uses floor of 10 to avoid penalizing new merchants.
  const manualDisputeRate =
    actualProofs > 0 ? (disputes / actualProofs) * 100 : 0;

  // Disputes until 40%: enforcement uses floor of 10 proofs (integrity.ts enforcer)
  const proofsForEnforcement = Math.max(10, actualProofs);
  const disputesTo40 = Math.ceil(
    Math.max(0, 0.4 * proofsForEnforcement - disputes),
  );

  const estimatedMonthlySavings = Math.round(
    manualDisputeRate * MONTHLY_SAVINGS_FACTOR * SAVINGS_PER_DISPUTE_NAIRA,
  );

  const manualPaidCount = paidLocks.filter(
    (l) => l.payment_method === "MANUAL",
  ).length;
  const paystackPaidCount = paidLocks.filter(
    (l) => l.payment_method === "PAYSTACK",
  ).length;

  const totalManual = manualPaidCount;
  const totalPaystack = paystackPaidCount;
  const conversionPremium =
    totalManual > 0
      ? (totalPaystack / totalManual - 1) * 100
      : totalPaystack > 0
        ? 100
        : 0;

  const revenueProtected = highRiskPaid.reduce(
    (sum, l) => sum + Number(l.final_price || 0),
    0,
  );

  // Affiliate potential: % of Paystack volume (simplified)
  const totalPaidValue = paidLocks.reduce(
    (sum, l) => sum + Number(l.final_price || 0),
    0,
  );
  const paystackValue = paidLocks
    .filter((l) => l.payment_method === "PAYSTACK")
    .reduce((sum, l) => sum + Number(l.final_price || 0), 0);
  const affiliateRevenuePotential = Math.round(paystackValue * 0.015); // ~1.5% of Paystack volume

  // Success & dispute rates: derived from lock data (Paid + Disputed) for consistency
  const totalSuccesses = manualPaidCount + paystackPaidCount;
  const totalDisputes = allLocks.filter((l) => l.status === "DISPUTED").length;
  const totalResolved = totalSuccesses + totalDisputes;
  const successRate =
    totalResolved > 0 ? (totalSuccesses / totalResolved) * 100 : 100;
  const disputeRate =
    totalResolved > 0 ? (totalDisputes / totalResolved) * 100 : 0;

  const totalCreated = allLocks.length;
  const convertingCount = manualPaidCount + paystackPaidCount;
  const nonConvertingCount = totalCreated - convertingCount;
  const conversionRate =
    totalCreated > 0 ? (convertingCount / totalCreated) * 100 : 0;

  const totalViews = (viewCountRes.data || []).reduce(
    (sum, l) => sum + (Number((l as { view_count?: number }).view_count) || 0),
    0,
  );

  return {
    manualDisputeRate,
    disputesAwayFromRestricted: disputesTo40,
    estimatedMonthlySavings,
    affiliateRevenuePotential,
    revenueProtected,
    conversionPremium,
    manualPaidCount,
    paystackPaidCount,
    successRate,
    disputeRate,
    totalCreated,
    convertingCount,
    nonConvertingCount,
    conversionRate,
    totalViews,
  };
}

/** Daily data point for trend charts (last 30 days) */
export interface DailyTrendPoint {
  date: string; // YYYY-MM-DD
  created: number;
  paid: number;
}

/**
 * Fetch daily trend data for charts. Uses daily_snapshots if available;
 * otherwise computes from price_locks and lock_events.
 */
export async function getDashboardTrends(
  merchantId: string,
  days = 30,
): Promise<DailyTrendPoint[]> {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  const dateKeys: string[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    dateKeys.push(d.toISOString().slice(0, 10));
  }

  // 1. Try daily_snapshots first (populated by cron)
  const { data: snapshots } = await supabaseAdmin
    .from("daily_snapshots")
    .select("snapshot_date, locks_created, locks_paid")
    .eq("merchant_id", merchantId)
    .gte("snapshot_date", dateKeys[0])
    .lte("snapshot_date", dateKeys[dateKeys.length - 1])
    .order("snapshot_date", { ascending: true });

  if (snapshots && snapshots.length > 0) {
    const byDate = new Map(
      snapshots.map((s) => [
        s.snapshot_date,
        { created: s.locks_created ?? 0, paid: s.locks_paid ?? 0 },
      ]),
    );
    return dateKeys.map((date) => ({
      date,
      created: byDate.get(date)?.created ?? 0,
      paid: byDate.get(date)?.paid ?? 0,
    }));
  }

  // 2. Fallback: compute from price_locks (created) + lock_events (PAID)
  const { data: locks } = await supabaseAdmin
    .from("price_locks")
    .select("id, created_at")
    .eq("merchant_id", merchantId)
    .gte("created_at", start.toISOString());

  const { data: paidEvents } = await supabaseAdmin
    .from("lock_events")
    .select("lock_id, created_at")
    .eq("event_type", "PAID")
    .gte("created_at", start.toISOString());

  // Resolve PAID events to merchant locks (lock_events RLS allows read of own)
  const merchantLockIds = new Set((locks || []).map((l) => l.id));
  const paidByDate = new Map<string, number>();
  for (const e of paidEvents || []) {
    if (!merchantLockIds.has(e.lock_id)) continue;
    const d = (e.created_at as string).slice(0, 10);
    paidByDate.set(d, (paidByDate.get(d) ?? 0) + 1);
  }

  const createdByDate = new Map<string, number>();
  for (const l of locks || []) {
    const d = (l.created_at as string).slice(0, 10);
    createdByDate.set(d, (createdByDate.get(d) ?? 0) + 1);
  }

  return dateKeys.map((date) => ({
    date,
    created: createdByDate.get(date) ?? 0,
    paid: paidByDate.get(date) ?? 0,
  }));
}
