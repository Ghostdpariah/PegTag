import { fetchWithRetry } from "./fetch-with-retry";

export const PRICING_CONFIG = {
  DEFAULT_BUFFER: 150, // 1.5%
  VOLATILE_BUFFER: 300, // 3.0%
  SPREAD_THRESHOLD_PCT: 5,
  STALE_THRESHOLD_MS: 2 * 60 * 1000, // 2 min — near real-time; run cron every 2 min
  /** Markup when only Binance Spot works (P2P failed). Configurable via env. */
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

interface ExchangeRateRow {
  updated_at: string;
  rate: number;
  source?: string | null;
  status?: string | null;
  buffer_bps?: number | null;
}

function normalizeOracleStatus(
  value: string | null | undefined,
): OracleResult["status"] {
  if (
    value === "LIVE_SINGLE" ||
    value === "LIVE_TRIANGULATED" ||
    value === "STALE" ||
    value === "FIXED" ||
    value === "FALLBACK"
  ) {
    return value;
  }
  return "LIVE_SINGLE";
}

async function getSupabaseAdminSafe() {
  try {
    const mod = await import("./supabase-admin");
    return mod.supabaseAdmin;
  } catch (error) {
    console.warn("[Oracle] Supabase admin unavailable, using fallback-only mode", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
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
  try {
    if (currency === "NGN")
      return { rate: 1, status: "FIXED", bufferBps: 0, source: "Fixed" };

    // 1. CHECK CACHE (when Supabase env is configured)
    const supabaseAdmin = await getSupabaseAdminSafe();
    let cached: ExchangeRateRow | null = null;
    if (supabaseAdmin) {
      const { data } = await supabaseAdmin
        .from("exchange_rates")
        .select("*")
        .eq("currency", currency)
        .maybeSingle();
      cached = data as ExchangeRateRow | null;
    }

    // 2. CACHE STRATEGY: Stale-While-Revalidate
    if (cached) {
      const age = Date.now() - new Date(cached.updated_at).getTime();

      // A. Fresh? Return immediately.
      if (age < PRICING_CONFIG.STALE_THRESHOLD_MS) {
        return {
          rate: cached.rate,
          status: normalizeOracleStatus(cached.status),
          bufferBps: cached.buffer_bps ?? 150,
          source: `Cached (${cached.source ?? "DB"})`,
        };
      }

      // B. Stale? Return stale data immediately (Fast UI), trigger update.
      triggerBackgroundUpdate(currency);

      return {
        rate: cached.rate,
        status: "STALE",
        bufferBps: cached.buffer_bps ?? 150,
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
  } catch (error) {
    console.warn("[Oracle] fetchLiveRate failed, returning safe fallback", {
      currency,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      rate: currency === "NGN" ? 1 : STATIC_FALLBACKS[currency] ?? STATIC_FALLBACKS["USD"],
      status: currency === "NGN" ? "FIXED" : "FALLBACK",
      bufferBps: currency === "NGN" ? 0 : 300,
      source: "System Fallback (Runtime Error)",
    };
  }
}

export interface ScrapeOptions {
  /** Use when both sources fail; if age < 24h, prefer over static fallback */
  lastCached?: { rate: number; updatedAt: string };
}

/**
 * 🔒 THE SCRAPER (Binance P2P + Binance Spot)
 * Called ONLY by the Cron Job / Background Worker.
 *
 * ACCURACY: Median of top 10 Binance P2P ads (street rate). Binance Spot (USDTNGN)
 * as fallback when P2P fails. exchangerate-api skipped to avoid free-tier quota issues.
 */
export async function scrapeBinanceAndOfficial(
  currency: string,
  options?: ScrapeOptions,
): Promise<OracleResult> {
  const markup = 1 + PRICING_CONFIG.SINGLE_SOURCE_MARKUP_PCT / 100;

  let streetRate = 0;
  const officialRate = 0; // exchangerate-api disabled (quota risk)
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
        maxRetries: 2,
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
    console.warn("[Oracle] Binance P2P failed", { currency, error: e instanceof Error ? e.message : String(e) });
  }

  // B. BINANCE SPOT — USDT/NGN ≈ USD/NGN; used when P2P fails
  let spotRateUsdNgn = 0;
  if (streetRate === 0 && officialRate === 0) {
    try {
      const spotRes = await fetchWithRetry(
        "https://api.binance.com/api/v3/ticker/price?symbol=USDTNGN",
        {
        timeoutMs: 8000,
        maxRetries: 2,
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
      console.warn("[Oracle] Binance Spot failed", { currency, error: e instanceof Error ? e.message : String(e) });
    }
  }

  // C. EXCHANGERATE-API (Open Access) — fallback when both Binance sources fail
  let exchangerateNgnPerUsd = 0;
  if (streetRate === 0 && spotRateUsdNgn === 0) {
    try {
      const erRes = await fetchWithRetry(
        "https://open.er-api.com/v6/latest/USD",
        { timeoutMs: 6000, maxRetries: 2, next: { revalidate: 0 } },
      );
      if (erRes.ok) {
        const data = await erRes.json();
        const rates = data?.rates;
        const ngn = rates?.NGN;
        if (ngn != null) {
          const num = parseFloat(String(ngn));
          if (!Number.isNaN(num) && num > 0) exchangerateNgnPerUsd = num;
        }
      }
    } catch (e) {
      console.warn("[Oracle] ExchangeRate-API fallback failed", { currency, error: e instanceof Error ? e.message : String(e) });
    }
  }

  // For USD: Spot gives NGN per USD directly. For GBP/EUR/CNY: triangulate via static
  // cross-rates. NGN per X = NGN per USD × USD per X.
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
    const rate = Math.round((spotRateForCurrency * markup) * 100) / 100;
    return {
      rate,
      status: "LIVE_SINGLE",
      bufferBps: 300,
      source: "Binance Spot (Fallback)",
    };
  }

  // ExchangeRate-API fallback when both Binance sources fail
  const exchangerateForCurrency =
    exchangerateNgnPerUsd > 0
      ? exchangerateNgnPerUsd * (USD_PER_CURRENCY[currency] ?? 1)
      : 0;

  if (exchangerateForCurrency > 0) {
    console.info("[Oracle] Using ExchangeRate-API fallback", { currency, source: "open.er-api.com" });
    const rate = Math.round((exchangerateForCurrency * markup) * 100) / 100;
    return {
      rate,
      status: "LIVE_SINGLE",
      bufferBps: 300,
      source: "ExchangeRate-API (Binance Failed)",
    };
  }

  // D. ALL FAILED — use last cached if fresh, else static fallback
  if (streetRate === 0 && spotRateUsdNgn === 0 && exchangerateNgnPerUsd === 0) {
    const lastCached = options?.lastCached;
    const maxAgeMs = 24 * 60 * 60 * 1000; // 24h
    if (
      lastCached &&
      lastCached.rate > 0 &&
      Date.now() - new Date(lastCached.updatedAt).getTime() < maxAgeMs
    ) {
      console.info("[Oracle] Using last cached rate", { currency, ageMs: Date.now() - new Date(lastCached.updatedAt).getTime() });
      return {
        rate: lastCached.rate,
        status: "STALE",
        bufferBps: 300,
        source: "Last Cached (Scrape Failed)",
      };
    }
    console.warn("[Oracle] All sources failed, using static fallback", { currency, rate: STATIC_FALLBACKS[currency] ?? STATIC_FALLBACKS["USD"] });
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

  // Keep 2 decimal precision for % change detection; display still rounds to whole Naira
  const rate = Math.round(finalRate * 100) / 100;
  return {
    rate,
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
