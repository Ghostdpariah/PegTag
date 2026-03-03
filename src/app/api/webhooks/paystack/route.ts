// src/app/api/webhooks/paystack/route.ts
// PAYMENT ARCHITECTURE: Lock payments use merchant secret; subscription uses platform secret.
// @see PAYMENT_ARCHITECTURE.md
import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { decryptPaystackSecret } from "@/lib/encryption";
import { isLockPaymentReference } from "@/lib/payment-architecture";
import { TRUST_BONUS_PAYMENT, TRUST_MAX } from "@/lib/trust-score";
import { getWebhookLimiter, getClientIdentifier, checkRateLimit } from "@/lib/rate-limit";
import { sendPaymentReceivedMerchantEmail } from "@/lib/mail";

const WEBHOOK_BODY_LIMIT = 100 * 1024; // 100KB max payload

export async function POST(req: Request) {
  try {
    const identifier = await getClientIdentifier();
    const limitResult = await checkRateLimit(getWebhookLimiter(), identifier);
    if (!limitResult.success) {
      return new NextResponse(limitResult.message, { status: 429 });
    }

    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json"))
      return new NextResponse("Bad Request", { status: 400 });

    const body = await req.text();
    if (body.length > WEBHOOK_BODY_LIMIT)
      return new NextResponse("Payload Too Large", { status: 413 });

    const signature = req.headers.get("x-paystack-signature");
    if (!signature) return new NextResponse("Unauthorized", { status: 401 });

    let event: { event?: string; data?: { reference?: string; amount?: number } };
    try {
      event = JSON.parse(body);
    } catch {
      return new NextResponse("Invalid JSON", { status: 400 });
    }

    const reference = event.data?.reference;

    // RULE: Lock reference → merchant secret. Else → platform secret (subscription).
    let secret: string | null = null;
    if (isLockPaymentReference(reference)) {
      const { data: lock } = await supabaseAdmin
        .from("price_locks")
        .select("merchant_id")
        .eq("id", reference)
        .single();
      if (lock) {
        const { data: m } = await supabaseAdmin
          .from("merchants")
          .select("paystack_secret_key_encrypted")
          .eq("id", lock.merchant_id)
          .single();
        if (m?.paystack_secret_key_encrypted) {
          secret = decryptPaystackSecret(m.paystack_secret_key_encrypted);
        }
      }
    }
    if (!secret) {
      secret = process.env.PAYSTACK_SECRET_KEY || null;
    }
    if (!secret) return new NextResponse("Unauthorized", { status: 401 });

    const expectedSignature = crypto
      .createHmac("sha512", secret)
      .update(body)
      .digest("hex");
    if (expectedSignature !== signature)
      return new NextResponse("Invalid Signature", { status: 401 });

    if (event.event === "charge.success" && reference) {
      const lockId = reference;
      // 2. Idempotency Guard: Have we processed this event already?
      const { data: existingEvent } = await supabaseAdmin
        .from("lock_events")
        .select("id")
        .eq("lock_id", lockId)
        .eq("event_type", "PAID")
        .single();

      if (existingEvent) {
        return new NextResponse("Already processed", { status: 200 });
      }

      // Only process lock payments (subscription handled by frontend callback)
      if (!isLockPaymentReference(lockId)) {
        return new NextResponse("OK", { status: 200 });
      }

      // 3. Process the Successful Lock Payment
      // A. Update Lock Liability Status
      await supabaseAdmin
        .from("price_locks")
        .update({
          status: "PAID",
          payment_method: "PAYSTACK",
        })
        .eq("id", lockId);

      // B. Fetch the Lock (merchant + tag for email)
      const { data: lock } = await supabaseAdmin
        .from("price_locks")
        .select("merchant_id, final_price, tag_id, tags(product_name)")
        .eq("id", lockId)
        .single();

      if (lock) {
        // C. Update Merchant Intelligence (Increment Paystack Success + Trust Score)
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
        // C2. Email merchant: payment received (wrapped so webhook never breaks)
        supabaseAdmin.auth.admin
          .getUserById(lock.merchant_id)
          .then(({ data: authUser }) => {
            const email = authUser?.user?.email;
            const tag = lock.tags == null ? null : Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
            const productName = (tag as { product_name?: string } | null)?.product_name ?? "Item";
            const finalPrice = Number(lock.final_price ?? 0);
            if (email) {
              sendPaymentReceivedMerchantEmail(email, {
                productName,
                finalPrice,
                lockId,
                paymentMethod: "PAYSTACK",
              }).catch((err) => console.warn("Paystack payment-received email failed:", err));
            }
          })
          .catch((err) => console.warn("Paystack payment-received email lookup failed:", err));
      }

      // D. Record the Immutable Event with Metadata for Affiliate Tracking
      await supabaseAdmin.from("lock_events").insert({
        lock_id: lockId,
        event_type: "PAID",
        metadata: {
          provider: "paystack",
          amount: event.data?.amount,
          paystack_reference: reference,
        },
      });
    }

    if (event.event === "charge.failed" && isLockPaymentReference(reference)) {
      const lockId = reference;
      // Verify lock exists to avoid FK violation (e.g. stale webhook, race)
      const { data: lockExists } = await supabaseAdmin
        .from("price_locks")
        .select("id")
        .eq("id", lockId)
        .single();
      if (lockExists) {
        await supabaseAdmin.from("lock_events").insert({
        lock_id: lockId,
        event_type: "PAYMENT_FAILED",
        metadata: {
          provider: "paystack",
          amount: event.data?.amount,
          paystack_reference: reference,
        },
      });
      }
    }

    return new NextResponse("Webhook processed securely", { status: 200 });
  } catch (error) {
    console.error("Webhook Guard Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
