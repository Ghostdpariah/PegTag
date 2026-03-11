/**
 * Auto-refresh cron: apply merchant rules to update unlocked ACTIVE locks when rate goes UP.
 * - Threshold: refresh when rate has moved UP >= merchant.auto_refresh_threshold_pct.
 * - Schedule: refresh at configured Nigerian time daily when current rate >= snapshot.
 * - We only ever apply a higher rate (never lower), so the tag price can only go up. Viewed or not, the feature stays useful.
 * Uses exchange_rates table (no extra paid API). Run after update-rates (e.g. every 15–60 min).
 */
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { applyNewRateToLock } from "@/app/actions/tags";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const MAX_REFRESHES_PER_RUN = 100;

function authCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = req.headers.get("authorization")?.trim();
  const cronSecretHeader = req.headers.get("x-cron-secret")?.trim();
  const querySecret = new URL(req.url).searchParams.get("secret")?.trim();
  return (
    authHeader === `Bearer ${secret}` ||
    authHeader === `Bearer${secret}` ||
    cronSecretHeader === secret ||
    querySecret === secret
  );
}

export async function GET(req: Request) {
  if (!authCron(req)) {
    return new NextResponse(
      process.env.CRON_SECRET ? "Unauthorized" : "CRON_SECRET not configured",
      { status: 401 }
    );
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    const now = new Date();
    const validUntilCutoff = new Date(now.getTime() + ONE_YEAR_MS).toISOString();
    const utcHour = now.getUTCHours();
    const utcMinute = now.getUTCMinutes();
    const inScheduleWindow = utcMinute < 15; // first 15 min of hour (e.g. 9:00–9:14 UTC)

    const { data: merchants, error: merError } = await supabase
      .from("merchants")
      .select("id, auto_refresh_enabled, auto_refresh_threshold_pct, auto_refresh_schedule_utc")
      .eq("auto_refresh_enabled", true)
      .or("auto_refresh_threshold_pct.not.is.null,auto_refresh_schedule_utc.not.is.null");

    if (merError || !merchants?.length) {
      return NextResponse.json({
        success: true,
        refreshed: 0,
        message: "No merchants with auto-refresh rules or DB error.",
        error: merError?.message,
      });
    }

    const { data: ratesRows } = await supabase
      .from("exchange_rates")
      .select("currency, rate");
    const ratesByCurrency: Record<string, number> = {};
    (ratesRows ?? []).forEach((r: { currency: string; rate: number }) => {
      const rate = Number(r.rate);
      if (rate > 0) ratesByCurrency[r.currency] = rate;
    });

    type LockRow = { id: string; fx_rate_snapshot: number; tags: { peg_currency?: string } | { peg_currency?: string }[] | null };
    const toRefresh: { lockId: string; newRate: number }[] = [];

    // Stored time is Nigerian time (WAT = UTC+1). Convert to UTC hour for comparison.
    const NIGERIA_UTC_OFFSET_HOURS = 1;
    for (const m of merchants) {
      const thresholdPct = m.auto_refresh_threshold_pct != null ? Number(m.auto_refresh_threshold_pct) : null;
      const scheduleNigeria = m.auto_refresh_schedule_utc as string | null; // stored as Nigerian time (e.g. 09:00)
      const scheduleHourNigeria = scheduleNigeria != null ? parseInt(scheduleNigeria.slice(0, 2), 10) : null;
      const utcHourToRun =
        scheduleHourNigeria != null
          ? (scheduleHourNigeria - NIGERIA_UTC_OFFSET_HOURS + 24) % 24
          : null;
      const runSchedule =
        utcHourToRun != null && inScheduleWindow && utcHour === utcHourToRun;

      const { data: locks, error: locksError } = await supabase
        .from("price_locks")
        .select("id, fx_rate_snapshot, tags ( peg_currency )")
        .eq("merchant_id", m.id)
        .eq("status", "ACTIVE")
        .gt("valid_until", validUntilCutoff);

      if (locksError || !locks?.length) continue;

      for (const lock of locks as unknown as (LockRow & { tags: { peg_currency?: string } | { peg_currency?: string }[] | null })[]) {

        const tag = lock.tags == null ? null : Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
        const pegCurrency = (tag && "peg_currency" in tag ? tag.peg_currency : null) ?? "USD";
        const currentRate = ratesByCurrency[pegCurrency];
        if (!currentRate || currentRate <= 0) continue;

        const snapshot = Number(lock.fx_rate_snapshot ?? 0);
        if (!snapshot || snapshot <= 0) continue;

        if (currentRate < snapshot) continue;

        let shouldRefresh = false;
        if (runSchedule) {
          shouldRefresh = true;
        } else if (thresholdPct != null && thresholdPct > 0) {
          const pctMoveUp = ((currentRate - snapshot) / snapshot) * 100;
          if (pctMoveUp >= thresholdPct) shouldRefresh = true;
        }

        if (shouldRefresh) {
          toRefresh.push({ lockId: lock.id, newRate: currentRate });
          if (toRefresh.length >= MAX_REFRESHES_PER_RUN) break;
        }
      }
      if (toRefresh.length >= MAX_REFRESHES_PER_RUN) break;
    }

    let refreshed = 0;
    for (const { lockId, newRate } of toRefresh) {
      const result = await applyNewRateToLock(lockId, newRate);
      if (result.success) refreshed++;
    }

    return NextResponse.json({
      success: true,
      refreshed,
      totalEligible: toRefresh.length,
      merchantsWithRules: merchants.length,
    });
  } catch (e) {
    console.error("Auto-refresh cron error", e);
    return NextResponse.json(
      { success: false, message: e instanceof Error ? e.message : "Auto-refresh failed." },
      { status: 500 }
    );
  }
}
