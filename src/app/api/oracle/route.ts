import { type NextRequest, NextResponse } from "next/server";
import { fetchLiveRate } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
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
