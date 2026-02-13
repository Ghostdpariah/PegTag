// src/app/api/cron/daily/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Protect this route from public access (ensure CRON_SECRET is set in Vercel)
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // ==========================================
    // THE REHABILITATION WORKER (Manifesto III.3)
    // ==========================================
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Find merchants eligible for rehabilitation
    const { data: eligibleMerchants } = await supabaseAdmin
      .from("merchants")
      .select("id")
      .eq("integrity_status", "RESTRICTED")
      .lte("restricted_at", thirtyDaysAgo.toISOString())
      .gte("paystack_success_count", 20);

    if (eligibleMerchants && eligibleMerchants.length > 0) {
      for (const merchant of eligibleMerchants) {
        // 1. Restore Status to GOOD
        await supabaseAdmin
          .from("merchants")
          .update({
            integrity_status: "GOOD",
            restricted_at: null, // Clear restriction timer
            paystack_success_count: 0, // Reset threshold for future cycles
          })
          .eq("id", merchant.id);

        // 2. Log Integrity Recovery
        await supabaseAdmin.from("integrity_history").insert({
          merchant_id: merchant.id,
          previous_status: "RESTRICTED",
          new_status: "GOOD",
          reason:
            "Automated Rehabilitation: 30 days passed with 20+ secure payments.",
        });
      }
    }

    // ==========================================
    // THE CLEANUP WORKER
    // ==========================================
    // Automatically expire unpaid locks that have passed their valid_until time
    await supabaseAdmin
      .from("price_locks")
      .update({ status: "EXPIRED" })
      .eq("status", "ACTIVE")
      .lt("valid_until", new Date().toISOString());

    return NextResponse.json({
      success: true,
      rehabilitated_count: eligibleMerchants?.length || 0,
    });
  } catch (error) {
    console.error("Cron Job Failed:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
