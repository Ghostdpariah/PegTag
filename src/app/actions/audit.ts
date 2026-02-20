"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getDashboardMetrics } from "@/lib/dashboard-metrics";
import { formatNaira, formatTagDate } from "@/lib/pegtag";

const EVENT_LABELS: Record<string, string> = {
  LOCK: "Lock Created",
  PAYMENT_START: "Payment Started",
  PROOF_UPLOADED: "Proof Uploaded",
  BUYER_CLAIMED_PAID: "Buyer claimed paid (no receipt)",
  PAID: "Payment Verified",
  DISPUTED: "Disputed",
};

function escapeCsv(str: string): string {
  if (str.includes(",") || str.includes('"') || str.includes("\n"))
    return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function formatMetadata(e: { event_type: string; metadata?: Record<string, unknown> }): string {
  const m = e.metadata || {};
  if (e.event_type === "PAID" && m.provider === "paystack") {
    const amount = m.amount != null ? formatNaira(Number(m.amount) / 100) : "";
    const ref = m.paystack_reference ? ` Ref: ${m.paystack_reference}` : "";
    return `Paystack • ${amount}${ref}`.trim();
  }
  if (e.event_type === "PAYMENT_START") {
    return (m.method as string) === "PAYSTACK" ? "Paystack" : "Manual Transfer";
  }
  if (e.event_type === "PROOF_UPLOADED") return "Manual proof submitted";
  if (e.event_type === "BUYER_CLAIMED_PAID") return "Buyer indicated paid; no receipt uploaded";
  if (e.event_type === "DISPUTED") return "Lock disputed by buyer";
  if (e.event_type === "LOCK") return "Tag created";
  return Object.keys(m).length > 0 ? JSON.stringify(m) : "";
}

/**
 * Export audit log for a merchant (Growth/Business).
 * Includes analytics summary + human-readable event log.
 *
 * Data is recorded for all tiers (lock_events, price_locks, daily_snapshots);
 * only the export action is gated by plan. When a Free/Starter merchant
 * upgrades, their first export includes full historical data.
 */
export async function exportLockEventsAction(): Promise<
  { success: true; csv: string } | { success: false; message: string }
> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Unauthorized" };

    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("subscription_tier, trust_score")
      .eq("id", user.id)
      .single();

    const canExport =
      merchant?.subscription_tier === "growth" || merchant?.subscription_tier === "business";
    if (!canExport) {
      return { success: false, message: "Audit export requires Growth or Business plan" };
    }

    const metrics = await getDashboardMetrics(user.id);

    const { data: locks } = await supabaseAdmin
      .from("price_locks")
      .select(`
        id,
        final_price,
        payment_method,
        status,
        created_at,
        tags ( product_name )
      `)
      .eq("merchant_id", user.id);

    const lockMap = new Map<
      string,
      { product_name: string; final_price: number; payment_method: string; status: string }
    >();
    (locks || []).forEach((l: any) => {
      const tag = l.tags;
      lockMap.set(l.id, {
        product_name: tag?.product_name ?? "—",
        final_price: Number(l.final_price || 0),
        payment_method: l.payment_method === "PAYSTACK" ? "Paystack" : "Manual",
        status: l.status,
      });
    });

    const lockIds = Array.from(lockMap.keys());
    let events: Array<{ lock_id: string; event_type: string; metadata?: Record<string, unknown>; created_at: string }> = [];

    if (lockIds.length > 0) {
      const { data: ev } = await supabaseAdmin
        .from("lock_events")
        .select("lock_id, event_type, metadata, created_at")
        .in("lock_id", lockIds)
        .order("created_at", { ascending: true });
      events = ev || [];
    }

    const csvRows: string[] = [];

    // --- ANALYTICS SUMMARY ---
    csvRows.push("PegTag Audit Log — Analytics Summary");
    csvRows.push("");
    csvRows.push("Metric,Value");
    csvRows.push(`Success Rate,${metrics.successRate.toFixed(1)}%`);
    csvRows.push(`Dispute Rate,${metrics.disputeRate.toFixed(1)}%`);
    csvRows.push(`Manual Paid,${metrics.manualPaidCount}`);
    csvRows.push(`Paystack Paid,${metrics.paystackPaidCount}`);
    csvRows.push(`Revenue Protected,${formatNaira(metrics.revenueProtected)}`);
    csvRows.push(`Conversion Premium (Paystack vs Manual),${metrics.conversionPremium.toFixed(1)}%`);
    csvRows.push(`Total Created,${metrics.totalCreated ?? 0}`);
    csvRows.push(`Converting (Paid),${metrics.convertingCount ?? 0}`);
    csvRows.push(`Non-Converting,${metrics.nonConvertingCount ?? 0}`);
    csvRows.push(`Conversion Rate,${(metrics.conversionRate ?? 0).toFixed(1)}%`);
    csvRows.push(`Manual Dispute Rate,${metrics.manualDisputeRate.toFixed(1)}%`);
    csvRows.push(`Disputes Away From Restricted,${metrics.disputesAwayFromRestricted}`);
    csvRows.push(`Trust Score,${merchant?.trust_score ?? "—"}`);
    csvRows.push(`Estimated Monthly Savings,${formatNaira(metrics.estimatedMonthlySavings)}`);
    csvRows.push(`Affiliate Revenue Potential,${formatNaira(metrics.affiliateRevenuePotential)}`);
    csvRows.push("");
    csvRows.push("— Event Log —");
    csvRows.push("");

    // --- EVENT LOG (human-readable) ---
    const eventHeaders = [
      "Lock ID",
      "Product",
      "Amount (NGN)",
      "Payment Method",
      "Event",
      "Details",
      "Date & Time",
    ];
    csvRows.push(eventHeaders.map(escapeCsv).join(","));

    for (const e of events) {
      const lock = lockMap.get(e.lock_id);
      const productName = lock?.product_name ?? "—";
      const amount = lock ? formatNaira(lock.final_price) : "—";
      const paymentMethod = lock?.payment_method ?? "—";
      const eventLabel = EVENT_LABELS[e.event_type] ?? e.event_type;
      const details = formatMetadata(e);
      const dateTime = formatTagDate(e.created_at);

      csvRows.push(
        [
          e.lock_id,
          productName,
          amount,
          paymentMethod,
          eventLabel,
          details,
          dateTime,
        ]
          .map(escapeCsv)
          .join(","),
      );
    }

    const csv = csvRows.join("\n");

    return { success: true, csv };
  } catch (error) {
    console.error("Audit export error:", error);
    return { success: false, message: "Export failed" };
  }
}
