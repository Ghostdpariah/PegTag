// src/app/api/cron/daily/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fetchLiveRate } from "@/lib/pricing";
import { PROOF_GRACE_HOURS, VOLATILITY_THRESHOLD_PCT } from "@/lib/pegtag";
import { sendMerchantDailyDigestEmail } from "@/lib/mail";
import { tierHasPriceChangeNotifications } from "@/lib/tiers";

// Vercel: allow up to 60s to avoid timeout on large datasets
export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Protect this route from public access (CRON_SECRET must be set)
// Supports: Authorization: Bearer X | x-cron-secret: X | ?secret=X (cron-job.org compatible)
export async function GET(req: Request) {
  const rawSecret = process.env.CRON_SECRET;
  const secret = rawSecret?.trim();
  const authHeader = req.headers.get("authorization")?.trim();
  const cronSecretHeader = req.headers.get("x-cron-secret")?.trim();
  const url = new URL(req.url);
  const querySecret = url.searchParams.get("secret")?.trim();

  const isValid =
    secret &&
    (authHeader === `Bearer ${secret}` ||
      authHeader === `Bearer${secret}` ||
      cronSecretHeader === secret ||
      querySecret === secret);

  if (!isValid) {
    return new NextResponse(
      secret ? "Unauthorized" : "CRON_SECRET not configured",
      { status: 401 }
    );
  }

  try {
    // ==========================================
    // THE REHABILITATION WORKER (Manifesto III.3)
    // Fixed: Last 20 Paystack payments since restricted_at, not total count
    // ==========================================
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: restrictedMerchants } = await supabaseAdmin
      .from("merchants")
      .select("id, restricted_at, email")
      .eq("integrity_status", "RESTRICTED")
      .lte("restricted_at", thirtyDaysAgo.toISOString());

    let rehabilitatedCount = 0;

    if (restrictedMerchants && restrictedMerchants.length > 0) {
      for (const merchant of restrictedMerchants) {
        const restrictedAt = merchant.restricted_at;
        if (!restrictedAt) continue;

        const { data: lastPaystackPaid } = await supabaseAdmin
          .from("price_locks")
          .select("id")
          .eq("merchant_id", merchant.id)
          .eq("status", "PAID")
          .eq("payment_method", "PAYSTACK")
          .gte("created_at", restrictedAt)
          .order("created_at", { ascending: false })
          .limit(20);

        const count = lastPaystackPaid?.length ?? 0;
        if (count >= 20) {
          await supabaseAdmin
            .from("merchants")
            .update({
              integrity_status: "GOOD",
              restricted_at: null,
              paystack_success_count: 0,
            })
            .eq("id", merchant.id);

          await supabaseAdmin.from("integrity_history").insert({
            merchant_id: merchant.id,
            previous_status: "RESTRICTED",
            new_status: "GOOD",
            reason:
              "Automated Rehabilitation: 30 days + 20 clean Paystack payments.",
          });
          rehabilitatedCount++;
        }
      }
    }

    // ==========================================
    // THE SNAPSHOT WORKER (Layer 5)
    // Aggregate yesterday's stats per merchant
    // Requires daily_snapshots table - run migration first
    // ==========================================
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().slice(0, 10);

    let merchantIds: string[] = [];
    try {
      const { data: merchantsWithActivity } = await supabaseAdmin
        .from("price_locks")
        .select("merchant_id")
        .or(`created_at.gte.${dateStr},updated_at.gte.${dateStr}`);

      merchantIds = [
        ...new Set(
          (merchantsWithActivity || []).map((r: { merchant_id: string }) => r.merchant_id),
        ),
      ];

      for (const mid of merchantIds) {
      const startOfDay = `${dateStr}T00:00:00.000Z`;
      const endOfDay = `${dateStr}T23:59:59.999Z`;

      const [
        { count: locksCreated },
        { data: paidLocks },
      ] = await Promise.all([
        supabaseAdmin
          .from("price_locks")
          .select("id", { count: "exact", head: true })
          .eq("merchant_id", mid)
          .gte("created_at", startOfDay)
          .lte("created_at", endOfDay),
        supabaseAdmin
          .from("price_locks")
          .select("final_price, payment_method, risk_score_snapshot")
          .eq("merchant_id", mid)
          .eq("status", "PAID")
          .gte("updated_at", startOfDay)
          .lte("updated_at", endOfDay),
      ]);

      const paid = paidLocks || [];
      const manualPaid = paid.filter((l) => l.payment_method === "MANUAL").length;
      const paystackPaid = paid.filter((l) => l.payment_method === "PAYSTACK").length;
      const revenueProtected = paid
        .filter((l) => (l.risk_score_snapshot ?? 0) > 30)
        .reduce((s, l) => s + Number(l.final_price || 0), 0);

      await supabaseAdmin.from("daily_snapshots").upsert(
        {
          merchant_id: mid,
          snapshot_date: dateStr,
          locks_created: locksCreated ?? 0,
          locks_paid: paid.length,
          revenue_protected: revenueProtected,
          manual_paid_count: manualPaid,
          paystack_paid_count: paystackPaid,
        },
        { onConflict: "merchant_id,snapshot_date" },
      );
    }
    } catch (snapshotErr) {
      console.warn("Snapshot worker skipped (table may not exist):", snapshotErr);
    }

    // ==========================================
    // THE COACH & WARNING (Layer 6)
    // ==========================================
    const coachRecipientIds = merchantIds; // Only merchants with activity yesterday

    const { data: warningCandidates } = await supabaseAdmin
      .from("merchants")
      .select("id")
      .in("integrity_status", ["GOOD", "WARNING"]);

    // allIds will include stale-rate merchants after staleByMerchant is computed below

    let digestSent = 0;

    // ==========================================
    // STALE-RATE DATA (Layer 6b)
    // Build staleByMerchant before the digest loop
    // ==========================================
    const staleByMerchant: Record<string, number> = {};
    try {
      const { data: activeLocksWithTags } = await supabaseAdmin
        .from("price_locks")
        .select("id, merchant_id, fx_rate_snapshot, tags(peg_currency)")
        .eq("status", "ACTIVE");

      type LockRow = { id: string; merchant_id: string; fx_rate_snapshot: number; tags: { peg_currency: string }[] };
      const getPegCurrency = (l: LockRow) => l.tags?.[0]?.peg_currency;
      const activeLocks = (activeLocksWithTags || []).filter((l: LockRow) => {
        const c = getPegCurrency(l);
        return c != null && c !== "NGN";
      }) as LockRow[];

      if (activeLocks.length > 0) {
        const uniqueCurrencies = [...new Set(activeLocks.map(getPegCurrency).filter(Boolean))] as string[];
        const currentRates: Record<string, number> = {};
        await Promise.all(
          uniqueCurrencies.map(async (c) => {
            const { rate } = await fetchLiveRate(c);
            currentRates[c] = rate;
          }),
        );

        const getVolatilityPct = (snapshot: number, current: number) =>
          snapshot > 0 && current > 0 ? (Math.abs(current - snapshot) / snapshot) * 100 : 0;

        for (const lock of activeLocks) {
          const peg = getPegCurrency(lock);
          if (!peg) continue;
          const current = currentRates[peg] ?? 0;
          if (getVolatilityPct(lock.fx_rate_snapshot, current) >= VOLATILITY_THRESHOLD_PCT) {
            staleByMerchant[lock.merchant_id] = (staleByMerchant[lock.merchant_id] ?? 0) + 1;
          }
        }
      }
    } catch (staleErr) {
      console.warn("Stale rate data skipped:", staleErr);
    }

    const allIds = [...new Set([
      ...coachRecipientIds,
      ...(warningCandidates || []).map((m: { id: string }) => m.id),
      ...Object.keys(staleByMerchant),
    ])];

    // ==========================================
    // CONSOLIDATED DAILY DIGEST (Layer 6)
    // One email per merchant: coach + dispute warning + stale rates
    // ==========================================
    for (const mid of allIds) {
      try {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(mid);
        const email = authUser?.user?.email;
        if (!email) continue;

        const startOfYesterday = `${dateStr}T00:00:00.000Z`;
        const endOfYesterday = `${dateStr}T23:59:59.999Z`;

        const [
          { count: locksCreated },
          { count: locksPaid },
        ] = await Promise.all([
          supabaseAdmin
            .from("price_locks")
            .select("id", { count: "exact", head: true })
            .eq("merchant_id", mid)
            .gte("created_at", startOfYesterday)
            .lte("created_at", endOfYesterday),
          supabaseAdmin
            .from("price_locks")
            .select("id", { count: "exact", head: true })
            .eq("merchant_id", mid)
            .eq("status", "PAID")
            .gte("updated_at", startOfYesterday)
            .lte("updated_at", endOfYesterday),
        ]);

        const created = locksCreated ?? 0;
        const paid = locksPaid ?? 0;
        const blocked = created > 0 ? Math.round(((created - paid) / created) * 100) : 0;

        const { data: merchant } = await supabaseAdmin
          .from("merchants")
          .select("manual_proofs_count, manual_disputes_count, integrity_status, subscription_tier")
          .eq("id", mid)
          .single();

        let disputesAway: number | undefined;
        if (merchant && merchant.integrity_status !== "RESTRICTED" && warningCandidates?.some((c: { id: string }) => c.id === mid)) {
          const proofs = Math.max(10, merchant.manual_proofs_count ?? 0);
          const disputes = merchant.manual_disputes_count ?? 0;
          const away = Math.ceil(Math.max(0, 0.4 * proofs - disputes));
          if (away > 0 && away <= 2) disputesAway = away;
        }

        const canReceivePriceChangeNotifications = tierHasPriceChangeNotifications(
          merchant?.subscription_tier,
        );
        const sections = {
          coach: created > 0 && coachRecipientIds.includes(mid)
            ? { locksCreated: created, locksPaid: paid, blockedPercent: blocked }
            : undefined,
          disputeWarning: disputesAway,
          staleRateCount: canReceivePriceChangeNotifications
            ? (staleByMerchant[mid] ?? undefined)
            : undefined,
        };

        const r = await sendMerchantDailyDigestEmail(email, sections);
        if (r.success && !r.skipped) digestSent++;
      } catch (emailErr) {
        console.warn(`Daily cron: skip merchant ${mid}`, emailErr);
      }
    }

    // ==========================================
    // THE CLEANUP WORKER
    // Paystack: expire when valid_until passed.
    // Manual: expire when valid_until + 24h passed (grace for proof upload). Refund credits (free tier only).
    // ==========================================
    const now = new Date().toISOString();
    const graceCutoff = new Date(Date.now() - PROOF_GRACE_HOURS * 60 * 60 * 1000).toISOString();

    // 1. Expire Paystack locks (valid_until passed)
    await supabaseAdmin
      .from("price_locks")
      .update({ status: "EXPIRED" })
      .eq("status", "ACTIVE")
      .eq("payment_method", "PAYSTACK")
      .lt("valid_until", now);

    // 2. Expire Manual locks (valid_until + grace passed). Include null payment_method (legacy) as manual.
    const { data: expiringManualLocks } = await supabaseAdmin
      .from("price_locks")
      .select("id, merchant_id")
      .eq("status", "ACTIVE")
      .or("payment_method.eq.MANUAL,payment_method.is.null")
      .lt("valid_until", graceCutoff);

    if (expiringManualLocks && expiringManualLocks.length > 0) {
      const merchantIds = [...new Set(expiringManualLocks.map((l: { merchant_id: string }) => l.merchant_id))];
      const { data: merchants } = await supabaseAdmin
        .from("merchants")
        .select("id, subscription_tier")
        .in("id", merchantIds);

      const freeTierIds = new Set(
        (merchants || []).filter((m: { subscription_tier: string }) => m.subscription_tier === "free").map((m: { id: string }) => m.id),
      );
      const refundCounts: Record<string, number> = {};
      for (const lock of expiringManualLocks) {
        if (freeTierIds.has(lock.merchant_id)) {
          refundCounts[lock.merchant_id] = (refundCounts[lock.merchant_id] ?? 0) + 1;
        }
      }
      for (const [mid, count] of Object.entries(refundCounts)) {
        await supabaseAdmin.rpc("increment", {
          row_id: mid,
          table_name: "merchants",
          field_name: "lock_credits",
          x: count,
        });
      }
    }

    await supabaseAdmin
      .from("price_locks")
      .update({ status: "EXPIRED" })
      .eq("status", "ACTIVE")
      .or("payment_method.eq.MANUAL,payment_method.is.null")
      .lt("valid_until", graceCutoff);

    return NextResponse.json({
      success: true,
      rehabilitated_count: rehabilitatedCount,
      digest_emails_sent: digestSent,
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("Cron Job Failed:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.message,
        hint:
          !process.env.CRON_SECRET
            ? "CRON_SECRET may be unset. Check Vercel env."
            : "Check Supabase, daily_snapshots migration, and RESEND_API_KEY.",
      },
      { status: 500 },
    );
  }
}
