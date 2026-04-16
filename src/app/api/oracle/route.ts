import { type NextRequest, NextResponse } from "next/server";
import { fetchLiveRate } from "@/lib/pricing";
import { getOracleLimiter, checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const FALLBACK_RATES: Record<string, number> = {
  USD: Number(process.env.FALLBACK_RATE_USD) || 1700,
  GBP: Number(process.env.FALLBACK_RATE_GBP) || 2180,
  EUR: Number(process.env.FALLBACK_RATE_EUR) || 1850,
  CNY: Number(process.env.FALLBACK_RATE_CNY) || 235,
  NGN: 1,
};

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  return forwarded?.split(",")[0]?.trim() || realIp || "unknown";
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const currency = searchParams.get("currency") || "USD";

  // Rate-limit failures should never take down oracle responses.
  // If limiter infra is misconfigured/unavailable, fail open and continue.
  try {
    const limiter = getOracleLimiter();
    const identifier = getClientIp(request);
    const limitResult = await checkRateLimit(limiter, identifier);
    if (!limitResult.success) {
      return NextResponse.json({ error: limitResult.message }, { status: 429 });
    }
  } catch (error) {
    console.warn("[Oracle API] Rate limiter failed; continuing without limiter", {
      currency,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  try {
    const data = await fetchLiveRate(currency);

    return NextResponse.json(
      {
        rate: data.rate,
        currency: currency,
        status: data.status,
        bufferBps: data.bufferBps,
        meta: { source: data.source },
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      },
    );
  } catch (error) {
    const rate = currency === "NGN" ? 1 : FALLBACK_RATES[currency] ?? FALLBACK_RATES["USD"];
    console.warn("[Oracle API] Error, returning fallback", { currency, rate, error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json(
      {
        rate,
        currency,
        status: "FALLBACK",
        bufferBps: 300,
        meta: { source: "System Fallback (Error)" },
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=10",
        },
      },
    );
  }
}
