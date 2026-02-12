import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: Request) {
  try {
    const { lock_id } = await req.json();
    if (!lock_id)
      return NextResponse.json({ error: "ID required" }, { status: 400 });

    // ATOMIC CONSUMPTION
    const { data: consumedLock, error } = await supabaseAdmin
      .from("price_locks")
      .update({ status: "CONSUMED" })
      .eq("id", lock_id)
      .eq("status", "ACTIVE")
      .gt("expires_at", new Date().toISOString())
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!consumedLock) {
      return NextResponse.json(
        { error: "Quote invalid or expired." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Confirmed",
      final_amount: consumedLock.locked_price,
    });
  } catch (e) {
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}
