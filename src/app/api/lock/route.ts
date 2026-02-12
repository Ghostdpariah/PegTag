import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { fetchLiveRate, calculateFinalLockPrice } from "@/lib/pricing";
import crypto from "crypto";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { tag_id, user_session_id } = body;

    // 🛡️ SECURITY: HMAC IP Hashing
    const rawIp = req.headers.get("x-forwarded-for") || "unknown";
    const ip = rawIp.split(",")[0].trim();
    const secret = process.env.IP_HASH_SECRET || "DEV_SECRET_CHANGE_ME";
    const ipHash = crypto.createHmac("sha256", secret).update(ip).digest("hex");

    if (!tag_id || !user_session_id)
      return NextResponse.json({ error: "Missing data" }, { status: 400 });

    // 1. VALIDATE TAG
    const { data: tag, error: tagError } = await supabaseAdmin
      .from("tags")
      .select("base_usd_price, valid_until, status, currency_code")
      .eq("id", tag_id)
      .maybeSingle();

    if (tagError || !tag)
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    if (tag.status?.toLowerCase() !== "active")
      return NextResponse.json({ error: "Inactive tag" }, { status: 403 });
    if (new Date(tag.valid_until) < new Date())
      return NextResponse.json({ error: "Tag expired" }, { status: 410 });

    // 2. CHECK EXISTING (Strict DB Query)
    const { data: existingLock } = await supabaseAdmin
      .from("price_locks")
      .select("*")
      .eq("tag_id", tag_id)
      .eq("session_id", user_session_id)
      .eq("status", "ACTIVE")
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (existingLock) {
      return NextResponse.json({
        success: true,
        lock_id: existingLock.id,
        price: existingLock.locked_price,
        expires_at: existingLock.expires_at,
        is_existing: true,
      });
    }

    // 3. FETCH & CALCULATE
    const oracleData = await fetchLiveRate(tag.currency_code);

    const finalPrice = calculateFinalLockPrice(
      tag.base_usd_price,
      oracleData.rate,
      oracleData.bufferBps,
    );

    // 4. ATOMIC CREATE
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 30);

    const { data: lock, error: lockError } = await supabaseAdmin
      .from("price_locks")
      .insert({
        tag_id: tag_id,
        oracle_rate: oracleData.rate,
        locked_price: finalPrice,
        expires_at: expiresAt.toISOString(),
        status: "ACTIVE",
        session_id: user_session_id,
        ip_hash: ipHash,
        currency: "NGN",

        // FORENSIC METADATA
        buffer_bps: oracleData.bufferBps,
        rate_status: oracleData.status,
        rate_source: oracleData.source,

        // IMMUTABLE SNAPSHOTS
        base_usd_price_snapshot: tag.base_usd_price,
        currency_code_snapshot: tag.currency_code,
      })
      .select()
      .single();

    if (lockError) {
      if (lockError.code === "23505")
        return NextResponse.json({ error: "Conflict" }, { status: 409 });
      throw lockError;
    }

    // ✅ FIX: Await the RPC call (No .catch())
    await supabaseAdmin.rpc("increment_scan_count", { row_id: tag_id });

    return NextResponse.json({
      success: true,
      lock_id: lock.id,
      price: finalPrice,
      expires_at: lock.expires_at,
    });
  } catch (error: any) {
    console.error("Lock Engine Error:", error);
    return NextResponse.json({ error: "System Error" }, { status: 500 });
  }
}
