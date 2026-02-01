import { type NextRequest, NextResponse } from "next/server";
import { type CurrencyCode } from "@/lib/pegtag";

// We force dynamic execution so we can set our own Cache-Control headers manually
export const dynamic = "force-dynamic";

// Local constant for the API response
const DEFAULT_BUFFER_BPS = 150; // 1.5%

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const currency = (searchParams.get("currency") || "USD") as CurrencyCode;

  // 1. NGN Special Case (Always 1:1)
  if (currency === "NGN") {
    return NextResponse.json(
      { rate: 1, status: "LIVE", bufferBps: 0 },
      {
        headers: {
          // Cache NGN response for 1 hour since it never changes
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
        },
      },
    );
  }

  const API_KEY = process.env.EXCHANGERATE_API_KEY;
  const rates: {
    source: string;
    rate: number;
    type: "OFFICIAL" | "PARALLEL";
  }[] = [];

  try {
    // ---------------------------------------------------------
    // 1. THE "STREET" TRUTH: DIRECT BINANCE P2P FETCH
    // ---------------------------------------------------------
    let streetDollarRate = 0;

    try {
      const p2pRes = await fetch(
        "https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent":
              "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
          body: JSON.stringify({
            asset: "USDT",
            fiat: "NGN",
            merchantCheck: false,
            page: 1,
            rows: 5,
            tradeType: "BUY",
            transAmount: "50000",
          }),
          next: { revalidate: 60 },
        },
      );

      if (p2pRes.ok) {
        const data = await p2pRes.json();
        const topAds = data.data.slice(0, 3);
        const avgP2PRate =
          topAds.reduce(
            (acc: number, ad: any) => acc + parseFloat(ad.adv.price),
            0,
          ) / topAds.length;

        if (avgP2PRate > 1000) {
          streetDollarRate = avgP2PRate;
          if (currency === "USD") {
            rates.push({
              source: "Binance_P2P_Direct",
              rate: avgP2PRate,
              type: "PARALLEL",
            });
          }
        }
      }
    } catch (err) {
      console.warn("Binance P2P Fetch Failed", err);
    }

    // ---------------------------------------------------------
    // 2. THE "OFFICIAL" BASELINE
    // ---------------------------------------------------------
    let officialCrossRate = 1;

    if (API_KEY) {
      try {
        const officialRes = await fetch(
          `https://v6.exchangerate-api.com/v6/${API_KEY}/latest/USD`,
          { next: { revalidate: 3600 } },
        );

        if (officialRes.ok) {
          const data = await officialRes.json();
          const officialNgn = data.conversion_rates?.NGN;

          if (officialNgn && data.conversion_rates[currency]) {
            const officialRate = officialNgn / data.conversion_rates[currency];
            rates.push({
              source: "ExchangeRateAPI",
              rate: officialRate,
              type: "OFFICIAL",
            });
            officialCrossRate = 1 / data.conversion_rates[currency];
          }
        }
      } catch (err) {
        console.warn("ExchangeRate-API Failed", err);
      }
    }

    // ---------------------------------------------------------
    // 3. CROSS-CALCULATION
    // ---------------------------------------------------------
    if (currency !== "USD" && streetDollarRate > 0) {
      const derivedStreetRate = streetDollarRate * officialCrossRate;
      rates.push({
        source: `Derived_from_Binance_P2P`,
        rate: derivedStreetRate,
        type: "PARALLEL",
      });
    }

    // ---------------------------------------------------------
    // 4. DECISION ENGINE
    // ---------------------------------------------------------
    if (rates.length === 0) throw new Error("All Sources Failed");

    const sortedRates = rates.sort((a, b) => b.rate - a.rate);
    const maxRate = sortedRates[0].rate;
    const minRate = sortedRates[sortedRates.length - 1].rate;

    const spread = ((maxRate - minRate) / minRate) * 100;
    const isVolatile = spread > 5;

    let finalRate = maxRate;

    if (sortedRates[0].type === "OFFICIAL" && rates.length === 1) {
      finalRate = finalRate * 1.15;
    }

    return NextResponse.json(
      {
        rate: Math.floor(finalRate),
        currency: currency,
        status: rates.length > 1 ? "LIVE_TRIANGULATED" : "LIVE_SINGLE",
        bufferBps: isVolatile ? 300 : DEFAULT_BUFFER_BPS,
        meta: {
          sources: rates.map((r) => r.source),
          spread: spread.toFixed(2) + "%",
          p2p_feed: streetDollarRate > 0 ? "ACTIVE" : "OFFLINE",
        },
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          // ✅ CRITICAL SCALE FIX:
          // 1. s-maxage=60: Tells Vercel CDN to cache this result for 60 seconds.
          //    This prevents your server from running 100x per minute.
          // 2. stale-while-revalidate=30: Serves old data instantly while fetching new data in background.
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      },
    );
  } catch (error) {
    console.error("Oracle Panic:", error);
    const FALLBACKS: Record<string, number> = {
      USD: 1680,
      GBP: 2150,
      EUR: 1850,
    };
    return NextResponse.json(
      {
        rate: FALLBACKS[currency] || 1680,
        currency: currency,
        status: "STALE",
        error: "Feed Error",
      },
      {
        // Don't cache errors, so the client retries soon
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
