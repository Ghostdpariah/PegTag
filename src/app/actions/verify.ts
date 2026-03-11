// src/app/actions/verify.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendBuyerLockedPriceEmail, sendManualProofUploadedMerchantEmail } from "@/lib/mail";
import { getPaystackChargeAmount } from "@/lib/paystack-fee";

/** Cookie name for claimer (buyer who started validity). Reduces disputes: only claimer can pay. */
const CLAIMER_COOKIE_NAME = "pegtag_claim";
const CLAIMER_COOKIE_MAX_AGE = 60 * 60; // 1 hour

/** Start validity clock when buyer indicates ready to pay. Returns new valid_until if started. Sets claimer cookie so only this buyer can pay. */
export async function startLockValidityAction(lockId: string): Promise<
  { success: true; validUntil: string } | { success: false; message: string }
> {
  const lockIdResult = lockIdSchema.safeParse(lockId);
  if (!lockIdResult.success) {
    return { success: false, message: lockIdResult.error.issues[0]?.message ?? "Invalid lock ID." };
  }

  const { data: rpcData, error } = await supabaseAdmin.rpc("start_lock_validity", {
    p_lock_id: lockId,
  });

  if (error) return { success: false, message: "Failed to start validity." };
  if (rpcData?.success === false) {
    const msg = rpcData?.message ?? "Failed.";
    return {
      success: false,
      message: msg === "LIMIT_REACHED"
        ? "This merchant has reached their lock limit. Please ask them for a new price tag."
        : msg,
    };
  }

  if (rpcData?.started) {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    cookieStore.set(CLAIMER_COOKIE_NAME, lockId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: CLAIMER_COOKIE_MAX_AGE,
      path: "/",
    });
    const { data: row } = await supabaseAdmin
      .from("price_locks")
      .select("valid_until, merchant_id, final_price, validity_minutes, tags(product_name)")
      .eq("id", lockId)
      .single();
    if (row?.valid_until) {
      // Notify merchant (fire-and-forget)
      const merchantId = (row as { merchant_id?: string }).merchant_id;
      const productName = (row as { tags?: { product_name?: string } })?.tags?.product_name ?? "Item";
      const finalPrice = Number((row as { final_price?: number }).final_price ?? 0);
      const validityMinutes = Number((row as { validity_minutes?: number }).validity_minutes ?? 15);
      if (merchantId) {
        supabaseAdmin
          .from("merchant_notifications")
          .insert({
            merchant_id: merchantId,
            type: "BUYER_LOCKED",
            lock_id: lockId,
            product_name: productName,
            final_price: finalPrice,
          })
          .then(
            () => {},
            (err: unknown) => console.warn("In-app notification insert failed:", err),
          );
        supabaseAdmin.auth.admin.getUserById(merchantId).then(({ data: authUser }) => {
          const email = authUser?.user?.email;
          if (email) {
            sendBuyerLockedPriceEmail(email, {
              productName,
              finalPrice,
              validityMinutes,
              lockId,
            }).catch((err) => console.warn("Buyer locked notification failed:", err));
          }
        });
      }
      return { success: true, validUntil: row.valid_until };
    }
  }

  // Not started (e.g. no validity_minutes on legacy lock) — fetch current valid_until for backward compat
  const { data: row } = await supabaseAdmin
    .from("price_locks")
    .select("valid_until")
    .eq("id", lockId)
    .single();
  if (row?.valid_until) return { success: true, validUntil: row.valid_until };
  return { success: false, message: "Lock not found." };
}

/** B2B: Update lock quantity and final_price from tag quantity_tiers. Lock must be ACTIVE. */
export async function updateLockQuantityAction(
  lockId: string,
  quantity: number
): Promise<
  { success: true; finalPrice: number; quantity: number } | { success: false; message: string }
> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { success: false, message: "Quantity must be at least 1." };
  }
  const lockIdResult = lockIdSchema.safeParse(lockId);
  if (!lockIdResult.success) {
    return { success: false, message: lockIdResult.error.issues[0]?.message ?? "Invalid lock ID." };
  }

  const { data: lock } = await supabaseAdmin
    .from("price_locks")
    .select("id, status, tag_id, fx_rate_snapshot, includes_vat, payment_method")
    .eq("id", lockId)
    .single();

  if (!lock || lock.status !== "ACTIVE") {
    return { success: false, message: "Lock not found or not active." };
  }

  const { data: tag } = await supabaseAdmin
    .from("tags")
    .select("quantity_tiers")
    .eq("id", lock.tag_id)
    .single();

  const tiers = (tag?.quantity_tiers as Array<{ min_qty: number; max_qty: number | null; unit_price_peg: number }> | null) ?? [];
  if (tiers.length === 0) {
    return { success: false, message: "This tag has no quantity tiers." };
  }

  const sorted = [...tiers].sort((a, b) => a.min_qty - b.min_qty);
  const tier = sorted.find(
    (t) => quantity >= t.min_qty && (t.max_qty == null || quantity <= t.max_qty)
  );
  if (!tier) {
    return { success: false, message: "Invalid quantity for this tag's tiers." };
  }

  const rate = Number(lock.fx_rate_snapshot ?? 0);
  if (!rate || rate <= 0) return { success: false, message: "Invalid rate on lock." };

  let base = quantity * tier.unit_price_peg * rate;
  if (lock.includes_vat) base *= 1.075;
  const baseRounded = Math.round(base);
  const finalPrice =
    lock.payment_method === "PAYSTACK"
      ? getPaystackChargeAmount(baseRounded).amountToCharge
      : baseRounded;

  const { error } = await supabaseAdmin
    .from("price_locks")
    .update({ quantity, final_price: finalPrice })
    .eq("id", lockId);

  if (error) {
    console.error("updateLockQuantity", error);
    return { success: false, message: "Failed to update lock." };
  }
  return { success: true, finalPrice, quantity };
}

import crypto from "crypto";
import { logSecurityEvent } from "@/lib/security-log";
import { decryptPaystackSecret } from "@/lib/encryption";
import { getProofUploadLimiter, checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { lockIdSchema, proofUploadSchema } from "@/lib/validations";
import { TRUST_BONUS_PAYMENT, TRUST_MAX } from "@/lib/trust-score";

export async function uploadManualProofAction(formData: FormData) {
  try {
    const limiter = getProofUploadLimiter();
    const identifier = await getClientIdentifier();
    const limitResult = await checkRateLimit(limiter, identifier);
    if (!limitResult.success) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", metadata: { reason: "rate_limit" } });
      return { success: false, message: limitResult.message };
    }

    const file = formData.get("receipt") as File | null;
    const lockId = String(formData.get("lockId") || "").trim();
    if (!file || !lockId) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", metadata: { reason: "missing_data" } });
      return { success: false, message: "Missing receipt or tag. Please select a file and try again." };
    }

    const lockIdResult = lockIdSchema.safeParse(lockId);
    if (!lockIdResult.success) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "invalid_format" } });
      return { success: false, message: lockIdResult.error.issues[0]?.message ?? "Invalid lock ID format." };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileSizeResult = proofUploadSchema.pick({ fileSize: true }).safeParse({ fileSize: buffer.length });
    if (!fileSizeResult.success) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "file_size", size: buffer.length } });
      return { success: false, message: fileSizeResult.error.issues[0]?.message ?? "Invalid file size." };
    }

    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("id, status")
      .eq("id", lockId)
      .single();

    if (!lock) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "failed", resource: lockId, metadata: { reason: "lock_not_found" } });
      return { success: false, message: "Lock not found." };
    }

    if (lock.status !== "ACTIVE") {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "lock_not_active", status: lock.status } });
      return {
        success: false,
        message: "This lock is no longer accepting proof uploads.",
      };
    }

    // 1. Anti-Griefing: Generate SHA-256 Hash of the file buffer
    const hash = crypto.createHash("sha256").update(buffer).digest("hex");

    // 2. The Sentinel Check
    const { data: existingHash } = await supabaseAdmin
      .from("proof_hashes")
      .select("file_hash")
      .eq("file_hash", hash)
      .single();

    if (existingHash) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "duplicate_hash" } });
      return {
        success: false,
        message:
          "This exact file was already used (same image = duplicate). Take a new photo or use a different receipt image. When testing, use a different file each time.",
      };
    }

    // 3. Upload to Storage (Make sure 'proofs' bucket exists in Supabase Dashboard!)
    const filePath = `receipts/${lockId}-${Date.now()}`;
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from("proofs")
      .upload(filePath, buffer, { contentType: file.type || "application/octet-stream" });

    if (uploadError) {
      console.error("Proof upload storage error:", uploadError.message, uploadError.name);
      await logSecurityEvent({
        eventType: "proof_upload",
        outcome: "failed",
        resource: lockId,
        metadata: { reason: "storage", error: uploadError.message },
      });
      return {
        success: false,
        message: "Receipt upload failed. Please try again with a different file or format (e.g. JPEG, PNG). If it keeps failing, contact support@pegtag.io.",
      };
    }

    // 4. Update Ledger State
    await supabaseAdmin
      .from("price_locks")
      .update({
        status: "PENDING_VERIFICATION",
        proof_url: uploadData.path,
        payment_method: "MANUAL",
      })
      .eq("id", lockId);

    // 5. Write Immutable History (Telemetry + Hash)
    await Promise.all([
      supabaseAdmin
        .from("proof_hashes")
        .insert({ file_hash: hash, lock_id: lockId }),
      supabaseAdmin.from("lock_events").insert({
        lock_id: lockId,
        event_type: "PROOF_UPLOADED",
      }),
    ]);

    // 6. Email merchant: proof uploaded — confirm you received the money
    const { data: lockRow } = await supabaseAdmin
      .from("price_locks")
      .select("merchant_id, final_price, tags(product_name)")
      .eq("id", lockId)
      .single();
    if (lockRow?.merchant_id) {
      supabaseAdmin.auth.admin.getUserById(lockRow.merchant_id).then(({ data: authUser }) => {
        const email = authUser?.user?.email;
        const tag = lockRow.tags == null ? null : Array.isArray(lockRow.tags) ? lockRow.tags[0] : lockRow.tags;
        const productName = (tag as { product_name?: string } | null)?.product_name ?? "Item";
        const finalPrice = Number(lockRow.final_price ?? 0);
        if (email) {
          sendManualProofUploadedMerchantEmail(email, {
            productName,
            finalPrice,
            lockId,
          }).catch((err) => console.warn("Manual proof uploaded email failed:", err));
        }
      });
    }

    return { success: true };
  } catch (error) {
    console.error("Proof upload error:", error);
    await logSecurityEvent({
      eventType: "proof_upload",
      outcome: "failed",
      metadata: { reason: "exception", error: error instanceof Error ? error.message : String(error) },
    }).catch(() => {});
    return {
      success: false,
      message: "Something went wrong uploading your receipt. Please try again. If it keeps failing, contact support@pegtag.io.",
    };
  }
}

/**
 * Buyer claims they have paid (manual) but did not upload a receipt.
 * Moves lock to PENDING_VERIFICATION so the merchant sees it in Dispute Center and can confirm when funds arrive.
 */
export async function claimManualPaidAction(lockId: string): Promise<
  { success: true } | { success: false; message: string }
> {
  const lockIdResult = lockIdSchema.safeParse(lockId);
  if (!lockIdResult.success) {
    return { success: false, message: lockIdResult.error.issues[0]?.message ?? "Invalid lock ID." };
  }
  const id = lockIdResult.data;

  const { data: lock } = await supabaseAdmin
    .from("price_locks")
    .select("id, status, payment_method")
    .eq("id", id)
    .single();

  if (!lock) return { success: false, message: "Lock not found." };
  if (lock.status === "PAID") return { success: true };
  if (lock.status === "PENDING_VERIFICATION") return { success: true };

  if (lock.status !== "ACTIVE") {
    return { success: false, message: "This tag is no longer accepting payment claims." };
  }

  const { error: updateError } = await supabaseAdmin
    .from("price_locks")
    .update({
      status: "PENDING_VERIFICATION",
      payment_method: "MANUAL",
      proof_url: null,
    })
    .eq("id", id);

  if (updateError) {
    console.error("claimManualPaid update error:", updateError);
    return { success: false, message: "Could not record your payment claim. Please try again." };
  }

  await supabaseAdmin.from("lock_events").insert({
    lock_id: id,
    event_type: "BUYER_CLAIMED_PAID",
    metadata: { note: "Buyer indicated they paid; no receipt uploaded" },
  });

  return { success: true };
}

/**
 * Verify Paystack lock payment (instant UX after Pop success).
 * RULE: Uses MERCHANT secret only. Platform key is never used for lock payments.
 * @see PAYMENT_ARCHITECTURE.md
 */
export async function verifyLockPaymentAction(lockId: string) {
  const lockIdResult = lockIdSchema.safeParse(lockId);
  if (!lockIdResult.success) {
    return { success: false, message: lockIdResult.error.issues[0]?.message ?? "Invalid lock ID." };
  }

  const { data: lock } = await supabaseAdmin
    .from("price_locks")
    .select("merchant_id")
    .eq("id", lockId)
    .single();
  if (!lock) return { success: false, message: "Lock not found." };

  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("paystack_secret_key_encrypted")
    .eq("id", lock.merchant_id)
    .single();
  const secret = merchant?.paystack_secret_key_encrypted
    ? decryptPaystackSecret(merchant.paystack_secret_key_encrypted)
    : null;
  if (!secret) return { success: false, message: "Merchant Paystack not configured." };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${lockId}`,
      {
        headers: { Authorization: `Bearer ${secret}` },
        cache: "no-store",
        signal: controller.signal,
      },
    );
    clearTimeout(timeoutId);

    if (!verifyRes.ok) {
      const text = await verifyRes.text();
      console.error("Paystack lock verify non-OK:", verifyRes.status, text?.slice(0, 200));
      return { success: false, message: "Payment verification failed. Try again shortly." };
    }

    let verifyData: { status?: boolean; data?: { status?: string; amount?: number } };
    try {
      verifyData = await verifyRes.json();
    } catch {
      return { success: false, message: "Invalid response from payment provider." };
    }

    if (!verifyData?.status || verifyData?.data?.status !== "success") {
      return { success: false, message: "Payment not yet confirmed." };
    }

    // Idempotency: already processed?
    const { data: existingEvent } = await supabaseAdmin
      .from("lock_events")
      .select("id")
      .eq("lock_id", lockId)
      .eq("event_type", "PAID")
      .single();

    if (existingEvent) return { success: true };

    // Update lock
    await supabaseAdmin
      .from("price_locks")
      .update({ status: "PAID", payment_method: "PAYSTACK" })
      .eq("id", lockId);

    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("merchant_id")
      .eq("id", lockId)
      .single();

    if (lock) {
      await supabaseAdmin.rpc("increment", {
        row_id: lock.merchant_id,
        table_name: "merchants",
        field_name: "paystack_success_count",
        x: 1,
      });
      const { data: m } = await supabaseAdmin
        .from("merchants")
        .select("trust_score")
        .eq("id", lock.merchant_id)
        .single();
      if (m) {
        const newTrustScore = Math.min(TRUST_MAX, (m.trust_score ?? TRUST_MAX) + TRUST_BONUS_PAYMENT);
        await supabaseAdmin
          .from("merchants")
          .update({ trust_score: newTrustScore })
          .eq("id", lock.merchant_id);
      }
    }

    await supabaseAdmin.from("lock_events").insert({
      lock_id: lockId,
      event_type: "PAID",
      metadata: {
        provider: "paystack",
        amount: verifyData.data?.amount,
        paystack_reference: lockId,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Verify lock payment error:", error);
    return { success: false, message: "Verification failed." };
  }
}
