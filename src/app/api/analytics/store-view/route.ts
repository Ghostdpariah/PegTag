// Phase 5: Record store page view for cohort analytics.
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const merchantId = body.merchant_id as string | undefined;
    if (!merchantId || typeof merchantId !== "string") {
      return NextResponse.json({ error: "Missing merchant_id" }, { status: 400 });
    }

    // Verify merchant exists and has a store (profile_slug)
    const { data: merchant, error: checkError } = await supabaseAdmin
      .from("merchants")
      .select("id, profile_slug")
      .eq("id", merchantId)
      .single();

    if (checkError || !merchant || !merchant.profile_slug?.trim()) {
      return NextResponse.json({ error: "Invalid merchant" }, { status: 400 });
    }

    const { error: insertError } = await supabaseAdmin
      .from("store_page_views")
      .insert({ merchant_id: merchantId });

    if (insertError) {
      console.error("[store-view] Insert error:", insertError);
      return NextResponse.json({ error: "Failed to record view" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[store-view]", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
