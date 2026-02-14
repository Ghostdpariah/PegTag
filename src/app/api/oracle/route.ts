import { type NextRequest, NextResponse } from "next/server";
import { fetchLiveRate } from "@/lib/pricing";
import { getOracleLimiter, checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  return forwarded?.split(",")[0]?.trim() || realIp || "unknown";
}

export async function GET(request: NextRequest) {
  const limiter = getOracleLimiter();
  const identifier = getClientIp(request);
  const limitResult = await checkRateLimit(limiter, identifier);
  if (!limitResult.success) {
    return NextResponse.json({ error: limitResult.message }, { status: 429 });
  }

  const searchParams = request.nextUrl.searchParams;
  const currency = searchParams.get("currency") || "USD";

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
    return NextResponse.json(
      { rate: 0, status: "ERROR", error: "Oracle Failed" },
      { status: 500 },
    );
  }
}
