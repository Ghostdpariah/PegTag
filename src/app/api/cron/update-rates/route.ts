import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { scrapeBinanceAndOfficial } from "@/lib/pricing";

export const dynamic = "force-dynamic";

// Supports: Authorization: Bearer X | x-cron-secret: X | ?secret=X (cron-job.org compatible)
export async function GET(req: Request) {
  const rawSecret = process.env.CRON_SECRET;
  const secret = rawSecret?.trim();
  const authHeader = req.headers.get("authorization")?.trim();
  const cronSecretHeader = req.headers.get("x-cron-secret")?.trim();
  const url = new URL(req.url);
  const querySecret = url.searchParams.get("secret")?.trim();

  const isValid =
    secret &&
    (authHeader === `Bearer ${secret}` ||
      authHeader === `Bearer${secret}` ||
      cronSecretHeader === secret ||
      querySecret === secret);

  if (!isValid) {
    return new NextResponse(
      secret ? "Unauthorized" : "CRON_SECRET not configured",
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const targetCurrency = searchParams.get("currency");
  const currencies = targetCurrency
    ? [targetCurrency]
    : ["USD", "GBP", "EUR", "CNY"];

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  // ✅ FIX: Explicitly typing the array so TypeScript knows what it holds
  const results: { currency: string; status: string }[] = [];

  await Promise.all(
    currencies.map(async (currency) => {
      try {
        const { data: lastCached } = await supabase
          .from("exchange_rates")
          .select("rate, updated_at")
          .eq("currency", currency)
          .maybeSingle();

        const data = await scrapeBinanceAndOfficial(currency, {
          lastCached:
            lastCached?.rate != null && lastCached?.updated_at
              ? {
                  rate: Number(lastCached.rate),
                  updatedAt: lastCached.updated_at,
                }
              : undefined,
        });

        // Schema-safe: only columns that exist in base exchange_rates table.
        // To add buffer_bps/status: run supabase/migrations/20250216000001_exchange_rates_buffer_status.sql
        const { error } = await supabase
          .from("exchange_rates")
          .upsert(
            {
              currency,
              rate: data.rate,
              source: data.source,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "currency" },
          );

        if (error) throw error;
        results.push({ currency, status: "updated" });
      } catch (e) {
        console.error(`Failed to update ${currency}`, e);
        results.push({ currency, status: "failed" });
      }
    }),
  );

  return NextResponse.json({ success: true, results });
}
