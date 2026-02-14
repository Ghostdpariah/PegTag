"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";

export interface DashboardMetrics {
  manualDisputeRate: number;
  disputesAwayFromRestricted: number;
  estimatedMonthlySavings: number;
  affiliateRevenuePotential: number;
  revenueProtected: number;
  conversionPremium: number; // % Paystack vs Manual
  manualPaidCount: number;
  paystackPaidCount: number;
  successRate: number; // % of resolved transactions that succeeded (paid)
  disputeRate: number; // % of resolved transactions that were disputed
}

const SAVINGS_PER_DISPUTE_NAIRA = 2500; // Estimated time cost per manual dispute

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
  ]);

  const merchant = merchantRes.data;
  const paidLocks = paidLocksRes.data || [];
  const highRiskPaid = highRiskPaidRes.data || [];

  const proofs = Math.max(10, merchant?.manual_proofs_count ?? 0);
  const disputes = merchant?.manual_disputes_count ?? 0;
  const manualDisputeRate =
    proofs > 0 ? (disputes / proofs) * 100 : 0;

  // Disputes until 40%: 0.4 * proofs <= disputes + x  =>  x >= 0.4*proofs - disputes
  const disputesTo40 = Math.ceil(
    Math.max(0, 0.4 * Math.max(10, merchant?.manual_proofs_count ?? 0) - disputes),
  );

  const estimatedMonthlySavings = Math.round(
    manualDisputeRate * 0.12 * SAVINGS_PER_DISPUTE_NAIRA,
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
      ? ((totalPaystack / totalManual - 1) * 100)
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

  // Success & dispute rates: reflect trust score drivers (paid +0.5, disputed -3)
  // Denominator = resolved outcomes only (Paid + Disputed). Both rates use same base.
  const totalSuccesses = manualPaidCount + paystackPaidCount;
  const totalDisputes = merchant?.manual_disputes_count ?? 0;
  const totalResolved = totalSuccesses + totalDisputes;
  const successRate =
    totalResolved > 0 ? (totalSuccesses / totalResolved) * 100 : 100;
  const disputeRate =
    totalResolved > 0 ? (totalDisputes / totalResolved) * 100 : 0;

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
  };
}
