// src/app/api/webhooks/paystack/route.ts
import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: Request) {
  try {
    const body = await req.text();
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

    const event = JSON.parse(body);

    if (event.event === "charge.success") {
      const lockId = event.data.reference; // Assuming you pass LockID as reference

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
        // C. Update Merchant Intelligence (Increment Paystack Success)
        await supabaseAdmin.rpc("increment", {
          row_id: lock.merchant_id,
          table_name: "merchants",
          field_name: "paystack_success_count",
          x: 1,
        });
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
