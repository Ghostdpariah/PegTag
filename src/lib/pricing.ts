import { supabaseAdmin } from "./supabase-admin";
import { fetchWithRetry } from "./fetch-with-retry";

export const PRICING_CONFIG = {
  DEFAULT_BUFFER: 150, // 1.5%
  VOLATILE_BUFFER: 300, // 3.0%
  SPREAD_THRESHOLD_PCT: 5,
  STALE_THRESHOLD_MS: 2 * 60 * 1000, // 2 min — near real-time; run cron every 2 min
  /** Markup when only one source works (exchangerate-api or Binance Spot). Configurable via env. */
  SINGLE_SOURCE_MARKUP_PCT: Number(process.env.FX_SINGLE_SOURCE_MARKUP_PCT) || 10,
};

/** Static fallbacks when no cache and scrape fails. Override via env: FALLBACK_RATE_USD, etc. */
const STATIC_FALLBACKS: Record<string, number> = {
  USD: Number(process.env.FALLBACK_RATE_USD) || 1700,
  GBP: Number(process.env.FALLBACK_RATE_GBP) || 2180,
  EUR: Number(process.env.FALLBACK_RATE_EUR) || 1850,
  CNY: Number(process.env.FALLBACK_RATE_CNY) || 235,
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export interface OracleResult {
  rate: number;
  status: "LIVE_SINGLE" | "LIVE_TRIANGULATED" | "STALE" | "FIXED" | "FALLBACK";
  bufferBps: number;
  source: string;
}

// Throttle: avoid request storms — max 1 background trigger per currency per 90s
const lastBackgroundTrigger: Record<string, number> = {};
const TRIGGER_COOLDOWN_MS = 90_000;

// Helper to trigger background update without blocking response.
// Skip in dev; throttle in prod to stay within API limits (Binance, exchangerate).
async function triggerBackgroundUpdate(currency: string) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const isDev =
    process.env.NODE_ENV === "development" ||
    appUrl.includes("localhost") ||
    appUrl.includes("127.0.0.1");
  if (isDev || !appUrl || !process.env.CRON_SECRET) return;

  const now = Date.now();
  if ((lastBackgroundTrigger[currency] || 0) + TRIGGER_COOLDOWN_MS > now) return;
  lastBackgroundTrigger[currency] = now;

  const endpoint = `${appUrl}/api/cron/update-rates?currency=${currency}`;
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

  // 1. CHECK CACHE
  const { data: cached } = await supabaseAdmin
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
        status: (cached as any).status ?? "LIVE_SINGLE",
        bufferBps: (cached as any).buffer_bps ?? 150,
        source: `Cached (${cached.source ?? "DB"})`,
      };
    }

    // B. Stale? Return stale data immediately (Fast UI), trigger update.
    triggerBackgroundUpdate(currency);

    return {
      rate: cached.rate,
      status: "STALE",
      bufferBps: (cached as any).buffer_bps ?? 150,
      source: `Stale Cache (${cached.source ?? "DB"})`,
    };
  }

  // 3. COLD START (No Cache)
  // Trigger update, but return immediate fallback to prevent "Thundering Herd"
  triggerBackgroundUpdate(currency);

  return {
    rate: STATIC_FALLBACKS[currency] ?? STATIC_FALLBACKS["USD"],
    status: "FALLBACK",
    bufferBps: 300,
    source: "System Fallback (Cold Start)",
  };
}

export interface ScrapeOptions {
  /** Use when both sources fail; if age < 24h, prefer over static fallback */
  lastCached?: { rate: number; updatedAt: string };
}

/**
 * 🔒 THE SCRAPER (Binance P2P + Official API)
 * Called ONLY by the Cron Job / Background Worker.
 *
 * ACCURACY: Median of top 10 Binance P2P ads (robust to outliers). exchangerate-api
 * as fallback, then Binance Spot (USDTNGN). Single-source markup via FX_SINGLE_SOURCE_MARKUP_PCT.
 */
export async function scrapeBinanceAndOfficial(
  currency: string,
  options?: ScrapeOptions,
): Promise<OracleResult> {
  const API_KEY = process.env.EXCHANGERATE_API_KEY;
  const markup = 1 + PRICING_CONFIG.SINGLE_SOURCE_MARKUP_PCT / 100;

  let streetRate = 0;
  let officialRate = 0;
  const sources: string[] = [];

  // A. BINANCE P2P — median of top 10 ads (robust to outliers)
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
          rows: 10,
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
      const ads = data?.data;
      if (Array.isArray(ads) && ads.length > 0) {
        const prices: number[] = [];
        for (const ad of ads.slice(0, 10)) {
          const p = ad?.adv?.price;
          if (p != null) {
            const num = parseFloat(String(p));
            if (!Number.isNaN(num) && num > 0) prices.push(num);
          }
        }
        if (prices.length > 0) {
          streetRate = median(prices);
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
        const rates = data?.conversion_rates;
        if (rates && typeof rates === "object") {
          const officialNgn = rates.NGN;
          const targetRate = rates[currency];
          if (officialNgn && targetRate) {
            officialRate = Number(officialNgn) / Number(targetRate);
            if (!Number.isNaN(officialRate)) sources.push("Official API");
          }
        }
      }
    }
  } catch (e) {
    console.warn("Oracle: Official API Failed", e);
  }

  // C. BINANCE SPOT (third fallback) — when both P2P and exchangerate-api fail
  // USDT/NGN on Spot ≈ USD/NGN; different endpoint than P2P, no API key required
  let spotRateUsdNgn = 0;
  if (streetRate === 0 && officialRate === 0) {
    try {
      const spotRes = await fetchWithRetry(
        "https://api.binance.com/api/v3/ticker/price?symbol=USDTNGN",
        {
          timeoutMs: 8000,
          maxRetries: 1,
          next: { revalidate: 0 },
        },
      );
      if (spotRes.ok) {
        const data = await spotRes.json();
        const p = data?.price;
        if (p != null) {
          const num = parseFloat(String(p));
          if (!Number.isNaN(num) && num > 0) {
            spotRateUsdNgn = num; // 1 USDT = num NGN ≈ 1 USD = num NGN
          }
        }
      }
    } catch (e) {
      console.warn("Oracle: Binance Spot Failed", e);
    }
  }

  // For USD: Spot gives us NGN per USD directly. For GBP/EUR/CNY: triangulate via static
  // cross-rates (exchangerate failed). NGN per X = NGN per USD × USD per X.
  const USD_PER_CURRENCY: Record<string, number> = {
    USD: 1,
    GBP: 1.27,
    EUR: 1.09,
    CNY: 0.14,
  };
  const spotRateForCurrency =
    spotRateUsdNgn > 0
      ? spotRateUsdNgn * (USD_PER_CURRENCY[currency] ?? 1)
      : 0;

  if (spotRateForCurrency > 0) {
    return {
      rate: Math.floor(spotRateForCurrency * markup),
      status: "LIVE_SINGLE",
      bufferBps: 300,
      source: "Binance Spot (Fallback)",
    };
  }

  // D. ALL FAILED — use last cached if fresh, else static fallback
  if (streetRate === 0 && officialRate === 0) {
    const lastCached = options?.lastCached;
    const maxAgeMs = 24 * 60 * 60 * 1000; // 24h
    if (
      lastCached &&
      lastCached.rate > 0 &&
      Date.now() - new Date(lastCached.updatedAt).getTime() < maxAgeMs
    ) {
      return {
        rate: Math.floor(lastCached.rate),
        status: "STALE",
        bufferBps: 300,
        source: "Last Cached (Scrape Failed)",
      };
    }
    return {
      rate: STATIC_FALLBACKS[currency] ?? STATIC_FALLBACKS["USD"],
      status: "STALE",
      bufferBps: 300,
      source: "Scrape Failed",
    };
  }

  // D. RATE SELECTION
  let finalRate = streetRate > 0 ? streetRate : officialRate;
  if (streetRate === 0 && officialRate > 0) {
    finalRate = officialRate * markup;
  }

  const isVolatile =
    streetRate > 0 && officialRate > 0
      ? Math.abs((streetRate - officialRate) / officialRate) >
        PRICING_CONFIG.SPREAD_THRESHOLD_PCT / 100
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
