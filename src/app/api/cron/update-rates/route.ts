import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { scrapeBinanceAndOfficial } from "@/lib/pricing";

export const dynamic = "force-dynamic";

// Supports: Authorization: Bearer X | x-cron-secret: X | ?secret=X (cron-job.org compatible)
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const cronSecretHeader = req.headers.get("x-cron-secret");
  const url = new URL(req.url);
  const querySecret = url.searchParams.get("secret");

  const isValid =
    secret &&
    (authHeader === `Bearer ${secret}` ||
      cronSecretHeader === secret ||
      querySecret === secret);

  if (!isValid) {
    return new NextResponse("Unauthorized", { status: 401 });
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
        const data = await scrapeBinanceAndOfficial(currency);

        const { error } = await supabase
          .from("exchange_rates")
          .upsert(
            {
              currency: currency,
              rate: data.rate,
              buffer_bps: data.bufferBps,
              status: data.status,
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
