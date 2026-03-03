// src/app/actions/integrity.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { logSecurityEvent } from "@/lib/security-log";
import { approveRejectSchema, rejectProofReasonSchema } from "@/lib/validations";
import {
  TRUST_BONUS_APPROVE,
  TRUST_PENALTY_REJECT,
  TRUST_MAX,
  TRUST_MIN,
} from "@/lib/trust-score";

async function getAuthUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/**
 * Executes the Dispute Logic & Trust Score Penalties (Reject)
 * Manifesto Rule III.1 & III.2
 * INVALID_PROOF (buyer uploaded fake proof): no penalty.
 * NO_PROOF (buyer claimed paid but never uploaded receipt): no penalty — buyer's fault.
 * OTHER or unspecified: counts as dispute, trust score reduced.
 */
export async function rejectManualProofAction(
  lockId: string,
  merchantId: string,
  rejectionReason?: "INVALID_PROOF" | "NO_PROOF" | "OTHER",
) {
  try {
    const parsed = approveRejectSchema.safeParse({
      lockId: String(lockId || "").trim(),
      merchantId: String(merchantId || "").trim(),
    });
    if (!parsed.success) {
      await logSecurityEvent({ eventType: "reject_proof", outcome: "blocked", resource: lockId, metadata: { reason: "invalid_input" } });
      return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid input." };
    }
    const reasonParsed = rejectionReason
      ? rejectProofReasonSchema.safeParse(rejectionReason)
      : { success: true, data: "OTHER" as const };
    const reason = reasonParsed.success ? reasonParsed.data : "OTHER";
    const id = parsed.data.lockId;
    const userId = await getAuthUserId();
    if (!userId || userId !== merchantId) {
      await logSecurityEvent({ eventType: "reject_proof", outcome: "denied", resource: id, metadata: { reason: "unauthorized" } });
      return { success: false, message: "Unauthorized" };
    }
    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("merchant_id, proof_url")
      .eq("id", id)
      .single();
    if (!lock || lock.merchant_id !== userId) {
      await logSecurityEvent({ eventType: "reject_proof", userId, resource: id, outcome: "denied", metadata: { reason: "ownership" } });
      return { success: false, message: "Lock not found or access denied." };
    }
    // 1. Mark Lock as Disputed & Refund the Credit atomically
    await supabaseAdmin
      .from("price_locks")
      .update({ status: "DISPUTED" })
      .eq("id", id);
    await supabaseAdmin.rpc("increment", {
      row_id: merchantId,
      table_name: "merchants",
      field_name: "lock_credits",
      x: 1,
    });

    // 2. Fetch Merchant Stats
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select(
        "manual_proofs_count, manual_disputes_count, invalid_proof_rejections_count, trust_score, integrity_status",
      )
      .eq("id", merchantId)
      .single();

    if (!merchant) throw new Error("Merchant not found");

    const invalidCount = (merchant as { invalid_proof_rejections_count?: number }).invalid_proof_rejections_count ?? 0;
    const hasProof = !!lock.proof_url;

    // NO_PROOF: buyer claimed paid but never uploaded — objectively verifiable, no penalty. (If proof exists, treat as OTHER.)
    const isNoProof = reason === "NO_PROOF" && !hasProof;

    // INVALID_PROOF: cap abuse. If >50% of rejections are INVALID_PROOF, treat new claims as OTHER.
    const totalRejections = merchant.manual_disputes_count + invalidCount;
    const ratioIfAccepted = (invalidCount + 1) / (totalRejections + 1);
    const abuseThreshold = 0.5;
    const isInvalidProof =
      reason === "INVALID_PROOF" && ratioIfAccepted <= abuseThreshold;

    const isNoPenalty = isNoProof || isInvalidProof;
    const newDisputeCount = isNoPenalty
      ? merchant.manual_disputes_count
      : merchant.manual_disputes_count + 1;
    const newTrustScore = isNoPenalty
      ? merchant.trust_score
      : Math.max(TRUST_MIN, merchant.trust_score - TRUST_PENALTY_REJECT);
    const disputeRate =
      (newDisputeCount / Math.max(1, merchant.manual_proofs_count)) * 100;

    let newStatus = merchant.integrity_status;
    let enforcerReason = "Standard Dispute";

    // 3. The Enforcer Logic (Tiered Penalties) — only when penalty applies
    if (!isNoPenalty && merchant.manual_proofs_count >= 10) {
      if (disputeRate > 40 && merchant.integrity_status !== "RESTRICTED") {
        newStatus = "RESTRICTED";
        enforcerReason = "Dispute rate exceeded 40%. Forced Paystack enabled.";
      } else if (disputeRate > 25 && merchant.integrity_status === "GOOD") {
        newStatus = "WARNING";
        enforcerReason = "Dispute rate exceeded 25%. Warning issued.";
      }
    }

    // 4. Update Merchant & Log History
    await supabaseAdmin
      .from("merchants")
      .update({
        manual_disputes_count: newDisputeCount,
        trust_score: newTrustScore,
        integrity_status: newStatus,
        ...(isInvalidProof ? { invalid_proof_rejections_count: invalidCount + 1 } : {}),
        // NO_PROOF never increments invalid_proof_rejections_count — it's a separate "buyer fault" category
        ...(newStatus === "RESTRICTED" &&
        merchant.integrity_status !== "RESTRICTED"
          ? { restricted_at: new Date().toISOString() }
          : {}),
      })
      .eq("id", merchantId);

    if (newStatus !== merchant.integrity_status) {
      await supabaseAdmin.from("integrity_history").insert({
        merchant_id: merchantId,
        previous_status: merchant.integrity_status,
        new_status: newStatus,
        reason: enforcerReason,
      });
    }

    // 5. Telemetry
    await supabaseAdmin
      .from("lock_events")
      .insert({
        lock_id: id,
        event_type: "DISPUTED",
        metadata:
          reason === "INVALID_PROOF"
            ? isInvalidProof
              ? { rejection_reason: "INVALID_PROOF" }
              : { rejection_reason: "INVALID_PROOF", overridden_to_other: true }
            : reason === "NO_PROOF"
              ? { rejection_reason: "NO_PROOF" }
              : undefined,
      });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/disputes");
    const overriddenToOther =
      reason === "INVALID_PROOF" && !isInvalidProof;
    return { success: true, overriddenToOther };
  } catch (error) {
    console.error("Reject Error:", error);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/**
 * Executes the Approval Logic & Trust Score Bonus (Accept)
 */
export async function approveManualProofAction(
  lockId: string,
  merchantId: string,
) {
  try {
    const parsed = approveRejectSchema.safeParse({
      lockId: String(lockId || "").trim(),
      merchantId: String(merchantId || "").trim(),
    });
    if (!parsed.success) {
      await logSecurityEvent({ eventType: "approve_proof", outcome: "blocked", resource: lockId, metadata: { reason: "invalid_input" } });
      return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid input." };
    }
    const id = parsed.data.lockId;
    const userId = await getAuthUserId();
    if (!userId || userId !== merchantId) {
      await logSecurityEvent({ eventType: "approve_proof", outcome: "denied", resource: id, metadata: { reason: "unauthorized" } });
      return { success: false, message: "Unauthorized" };
    }
    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("merchant_id")
      .eq("id", id)
      .single();
    if (!lock || lock.merchant_id !== userId) {
      await logSecurityEvent({ eventType: "approve_proof", userId, resource: id, outcome: "denied", metadata: { reason: "ownership" } });
      return { success: false, message: "Lock not found or access denied." };
    }
    // 1. Mark Lock as PAID
    await supabaseAdmin
      .from("price_locks")
      .update({ status: "PAID" })
      .eq("id", id);

    // 1b. Email merchant: payment confirmed (manual)
    const { data: lockRow } = await supabaseAdmin
      .from("price_locks")
      .select("merchant_id, final_price, tags(product_name)")
      .eq("id", id)
      .single();
    if (lockRow?.merchant_id) {
      const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(lockRow.merchant_id);
      const email = authUser?.user?.email;
      const tag = lockRow.tags == null ? null : Array.isArray(lockRow.tags) ? lockRow.tags[0] : lockRow.tags;
      const productName = (tag as { product_name?: string } | null)?.product_name ?? "Item";
      const finalPrice = Number(lockRow.final_price ?? 0);
      if (email) {
        const { sendPaymentReceivedMerchantEmail } = await import("@/lib/mail");
        sendPaymentReceivedMerchantEmail(email, {
          productName,
          finalPrice,
          lockId: id,
          paymentMethod: "MANUAL",
        }).catch((err) => console.warn("Payment received (manual) email failed:", err));
      }
    }

    // 2. Fetch Merchant Stats
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("manual_proofs_count, trust_score")
      .eq("id", merchantId)
      .single();

    if (!merchant) throw new Error("Merchant not found");

    const newProofsCount = merchant.manual_proofs_count + 1;
    const newTrustScore = Math.min(TRUST_MAX, merchant.trust_score + TRUST_BONUS_APPROVE);

    // 3. Update Merchant Stats
    await supabaseAdmin
      .from("merchants")
      .update({
        manual_proofs_count: newProofsCount,
        trust_score: newTrustScore,
      })
      .eq("id", merchantId);

    // 4. Telemetry
    await supabaseAdmin
      .from("lock_events")
      .insert({ lock_id: id, event_type: "PAID" });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/disputes");
    return { success: true };
  } catch (error) {
    console.error("Approve Error:", error);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}
