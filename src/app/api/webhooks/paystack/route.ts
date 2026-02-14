// src/app/api/webhooks/paystack/route.ts
import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

const WEBHOOK_BODY_LIMIT = 100 * 1024; // 100KB max payload

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json"))
      return new NextResponse("Bad Request", { status: 400 });

    const body = await req.text();
    if (body.length > WEBHOOK_BODY_LIMIT)
      return new NextResponse("Payload Too Large", { status: 413 });

    const signature = req.headers.get("x-paystack-signature");
    const secret = process.env.PAYSTACK_SECRET_KEY;

    // 1. Regulatory Guard: Verify Event Source Cryptographically
    if (!secret || !signature)
      return new NextResponse("Unauthorized", { status: 401 });
    const expectedSignature = crypto
      .createHmac("sha512", secret)
      .update(body)
      .digest("hex");
    if (expectedSignature !== signature)
      return new NextResponse("Invalid Signature", { status: 401 });

    let event: { event?: string; data?: { reference?: string; amount?: number } };
    try {
      event = JSON.parse(body);
    } catch {
      return new NextResponse("Invalid JSON", { status: 400 });
    }

    if (event.event === "charge.success" && event.data?.reference) {
      const lockId = event.data.reference;

      // 2. Idempotency Guard: Have we processed this event already?
      const { data: existingEvent } = await supabaseAdmin
        .from("lock_events")
        .select("id")
        .eq("lock_id", lockId)
        .eq("event_type", "PAID")
        .single();

      if (existingEvent) {
        // We already processed this. Return 200 to tell Paystack to stop trying.
        return new NextResponse("Already processed", { status: 200 });
      }

      // 3. Process the Successful Payment
      // A. Update Lock Liability Status
      await supabaseAdmin
        .from("price_locks")
        .update({
          status: "PAID",
          payment_method: "PAYSTACK",
        })
        .eq("id", lockId);

      // B. Fetch the Lock to find the Merchant ID
      const { data: lock } = await supabaseAdmin
        .from("price_locks")
        .select("merchant_id")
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
        // Trust score bonus: +0.5 for successful Paystack payment (same as manual approval)
        const { data: m } = await supabaseAdmin
          .from("merchants")
          .select("trust_score")
          .eq("id", lock.merchant_id)
          .single();
        if (m) {
          const newTrustScore = Math.min(100, (m.trust_score ?? 100) + 0.5);
          await supabaseAdmin
            .from("merchants")
            .update({ trust_score: newTrustScore })
            .eq("id", lock.merchant_id);
        }
      }

      // D. Record the Immutable Event with Metadata for Affiliate Tracking
      await supabaseAdmin.from("lock_events").insert({
        lock_id: lockId,
        event_type: "PAID",
        metadata: {
          provider: "paystack",
          amount: event.data.amount,
          paystack_reference: event.data.reference,
        },
      });
    }

    return new NextResponse("Webhook processed securely", { status: 200 });
  } catch (error) {
    console.error("Webhook Guard Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
