"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";

/**
 * Phase 5: FX-exposed serious cohort.
 * Definition: merchants who create tags with non-NGN peg currency
 * AND (Paystack connected OR store slug set).
 */
export interface Phase5CohortMetrics {
  cohortSize: number;
  activeFxProtectedTagsCount: number; // tags with peg_currency != NGN from cohort
  paystackCount: number;
  manualCount: number;
  paystackVsManualRatio: string; // e.g. "65% Paystack / 35% Manual"
  disputeRate: number; // % of resolved (PAID + DISPUTED) that are DISPUTED
  storePageViews: number;
  totalVerifyViews: number;
  paidCount: number;
  verifyConversion: number; // paid / verify views * 100
}

export async function getPhase5CohortMetrics(): Promise<Phase5CohortMetrics> {
  // 1. Cohort: merchants with at least one tag (peg_currency != NGN) AND (Paystack OR profile_slug)
  const { data: fxTags } = await supabaseAdmin
    .from("tags")
    .select("merchant_id")
    .neq("peg_currency", "NGN");

  const fxMerchantIds = [...new Set((fxTags || []).map((t) => t.merchant_id))];
  if (fxMerchantIds.length === 0) {
    return {
      cohortSize: 0,
      activeFxProtectedTagsCount: 0,
      paystackCount: 0,
      manualCount: 0,
      paystackVsManualRatio: "—",
      disputeRate: 0,
      storePageViews: 0,
      totalVerifyViews: 0,
      paidCount: 0,
      verifyConversion: 0,
    };
  }

  const { data: merchants } = await supabaseAdmin
    .from("merchants")
    .select("id, paystack_public_key, profile_slug")
    .in("id", fxMerchantIds);

  const cohortIds = (merchants || []).filter(
    (m) =>
      (m.paystack_public_key && (m.paystack_public_key as string).trim() !== "") ||
      (m.profile_slug && (m.profile_slug as string).trim() !== "")
  ).map((m) => m.id);

  if (cohortIds.length === 0) {
    return {
      cohortSize: 0,
      activeFxProtectedTagsCount: 0,
      paystackCount: 0,
      manualCount: 0,
      paystackVsManualRatio: "—",
      disputeRate: 0,
      storePageViews: 0,
      totalVerifyViews: 0,
      paidCount: 0,
      verifyConversion: 0,
    };
  }

  // 2. FX tags from cohort merchants
  const { data: cohortFxTags } = await supabaseAdmin
    .from("tags")
    .select("id")
    .in("merchant_id", cohortIds)
    .neq("peg_currency", "NGN");

  const activeFxProtectedTagsCount = cohortFxTags?.length ?? 0;

  // 3. Locks from cohort (need tag.peg_currency for FX)
  const { data: locks } = await supabaseAdmin
    .from("price_locks")
    .select("id, status, payment_method, view_count, merchant_id, tags(peg_currency)")
    .in("merchant_id", cohortIds);

  const fxLockIds = new Set(
    (locks || [])
      .filter((l) => {
        const tag = Array.isArray(l.tags) ? l.tags[0] : l.tags;
        return tag && (tag as { peg_currency?: string }).peg_currency !== "NGN";
      })
      .map((l) => l.id)
  );

  const resolvedLocks = (locks || []).filter(
    (l) => (l.status === "PAID" || l.status === "DISPUTED") && fxLockIds.has(l.id)
  );
  const paidLocks = resolvedLocks.filter((l) => l.status === "PAID");
  const disputedLocks = resolvedLocks.filter((l) => l.status === "DISPUTED");
  const paystackCount = paidLocks.filter((l) => l.payment_method === "PAYSTACK").length;
  const manualCount = paidLocks.filter((l) => l.payment_method === "MANUAL").length;

  const totalResolved = resolvedLocks.length;
  const disputeRate =
    totalResolved > 0 ? (disputedLocks.length / totalResolved) * 100 : 0;

  const totalPaid = paystackCount + manualCount;
  const paystackVsManualRatio =
    totalPaid > 0
      ? `${Math.round((paystackCount / totalPaid) * 100)}% Paystack / ${Math.round((manualCount / totalPaid) * 100)}% Manual`
      : "—";

  // 4. Store page views
  let storePageViews = 0;
  try {
    const { count } = await supabaseAdmin
      .from("store_page_views")
      .select("id", { count: "exact", head: true })
      .in("merchant_id", cohortIds);
    storePageViews = count ?? 0;
  } catch {
    // Table may not exist before migration
  }

  // 5. Verify views (view_count on locks from cohort)
  const totalVerifyViews = (locks || [])
    .filter((l) => fxLockIds.has(l.id))
    .reduce((sum, l) => sum + (Number((l as { view_count?: number }).view_count) || 0), 0);

  const paidCount = totalPaid;
  const verifyConversion =
    totalVerifyViews > 0 ? (paidCount / totalVerifyViews) * 100 : 0;

  return {
    cohortSize: cohortIds.length,
    activeFxProtectedTagsCount,
    paystackCount,
    manualCount,
    paystackVsManualRatio,
    disputeRate,
    storePageViews,
    totalVerifyViews,
    paidCount,
    verifyConversion,
  };
}
