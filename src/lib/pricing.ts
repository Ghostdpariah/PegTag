import { createClient } from "@supabase/supabase-js";
import { fetchWithRetry } from "./fetch-with-retry";

export const PRICING_CONFIG = {
  DEFAULT_BUFFER: 150, // 1.5%
  VOLATILE_BUFFER: 300, // 3.0%
  SPREAD_THRESHOLD: 5,
  STALE_THRESHOLD_MS: 5 * 60 * 1000, // 5 Minutes
};

export interface OracleResult {
  rate: number;
  status: "LIVE_SINGLE" | "LIVE_TRIANGULATED" | "STALE" | "FIXED" | "FALLBACK";
  bufferBps: number;
  source: string;
}

// Helper to trigger background update without blocking response
async function triggerBackgroundUpdate(currency: string) {
  const endpoint = `${process.env.NEXT_PUBLIC_APP_URL}/api/cron/update-rates?currency=${currency}`;
  fetchWithRetry(endpoint, {
    method: "GET",
    headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
    timeoutMs: 15_000,
    maxRetries: 0,
  }).catch((err) => console.error("Background update failed", err));
}

export async function fetchLiveRate(
  currency: string = "USD",
): Promise<OracleResult> {
  if (currency === "NGN")
    return { rate: 1, status: "FIXED", bufferBps: 0, source: "Fixed" };

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  // 1. CHECK CACHE
  const { data: cached } = await supabase
    .from("exchange_rates")
    .select("*")
    .eq("currency", currency)
    .maybeSingle();

  // 2. CACHE STRATEGY: Stale-While-Revalidate
  if (cached) {
    const age = Date.now() - new Date(cached.updated_at).getTime();

    // A. Fresh? Return immediately.
    if (age < PRICING_CONFIG.STALE_THRESHOLD_MS) {
      return {
        rate: cached.rate,
        status: cached.status as any,
        bufferBps: cached.buffer_bps,
        source: `Cached (${cached.source})`,
      };
    }

    // B. Stale? Return stale data immediately (Fast UI), trigger update.
    triggerBackgroundUpdate(currency);

    return {
      rate: cached.rate,
      status: "STALE",
      bufferBps: cached.buffer_bps,
      source: `Stale Cache (${cached.source})`,
    };
  }

  // 3. COLD START (No Cache)
  // Trigger update, but return immediate fallback to prevent "Thundering Herd"
  triggerBackgroundUpdate(currency);

  const FALLBACKS: Record<string, number> = {
    USD: 1680,
    GBP: 2150,
    EUR: 1850,
    CNY: 230,
  };
  return {
    rate: FALLBACKS[currency] || 1680,
    status: "FALLBACK",
    bufferBps: 300,
    source: "System Fallback (Cold Start)",
  };
}

/**
 * 🔒 THE SCRAPER (Binance + Official)
 * Called ONLY by the Cron Job / Background Worker
 */
export async function scrapeBinanceAndOfficial(
  currency: string,
): Promise<OracleResult> {
  const API_KEY = process.env.EXCHANGERATE_API_KEY;
  let streetRate = 0;
  let officialRate = 0;
  let sources = [];

  // A. BINANCE P2P (retries + 8s timeout)
  try {
    const p2pRes = await fetchWithRetry(
      "https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0.0.0",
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
        timeoutMs: 8000,
        maxRetries: 1,
        next: { revalidate: 0 },
      },
    );

    if (p2pRes.ok) {
      const data = await p2pRes.json();
      if (data?.data && Array.isArray(data.data)) {
        const topAds = data.data.slice(0, 3);
        if (topAds.length > 0) {
          streetRate =
            topAds.reduce(
              (acc: number, ad: any) => acc + parseFloat(ad.adv.price),
              0,
            ) / topAds.length;
          sources.push("Binance P2P");
        }
      }
    }
  } catch (e) {
    console.warn("Oracle: Binance P2P Failed", e);
  }

  // B. OFFICIAL API (retries + 10s timeout)
  try {
    if (API_KEY) {
      const officialRes = await fetchWithRetry(
        `https://v6.exchangerate-api.com/v6/${API_KEY}/latest/USD`,
        {
          timeoutMs: 10_000,
          maxRetries: 1,
          next: { revalidate: 0 },
        },
      );

      if (officialRes.ok) {
        const data = await officialRes.json();
        if (data?.conversion_rates) {
          const officialNgn = data.conversion_rates.NGN;
          const targetRate = data.conversion_rates[currency];
          if (officialNgn && targetRate) {
            officialRate = officialNgn / targetRate;
            sources.push("Official API");
          }
        }
      }
    }
  } catch (e) {
    console.warn("Oracle: Official API Failed", e);
  }

  // C. LOGIC
  if (streetRate === 0 && officialRate === 0) {
    const FALLBACKS: Record<string, number> = {
      USD: 1680,
      GBP: 2150,
      EUR: 1850,
      CNY: 230,
    };
    return {
      rate: FALLBACKS[currency] || 1680,
      status: "STALE",
      bufferBps: 300,
      source: "Scrape Failed",
    };
  }

  let finalRate = streetRate > 0 ? streetRate : officialRate;
  if (streetRate === 0 && officialRate > 0) finalRate = finalRate * 1.15;

  const isVolatile =
    streetRate > 0 && officialRate > 0
      ? Math.abs((streetRate - officialRate) / officialRate) > 0.05
      : false;

  return {
    rate: Math.floor(finalRate),
    status: sources.length > 1 ? "LIVE_TRIANGULATED" : "LIVE_SINGLE",
    bufferBps: isVolatile ? 300 : 150,
    source: sources.join("+"),
  };
}

export function calculateFinalLockPrice(
  baseUsdPrice: number,
  rate: number,
  bufferBps: number,
): number {
  const multiplier = 1 + bufferBps / 10000;
  return Math.ceil(baseUsdPrice * rate * multiplier);
}
