// src/lib/rate-limit.ts
// Upstash Redis rate limiting — degrades gracefully with in-memory fallback

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/** In-memory fallback when Upstash is unavailable. Per-process only; use Redis in production. */
function createInMemoryWebhookLimiter(): Ratelimit {
  const limit = 200;
  const windowMs = 60_000;
  const store = new Map<string, { count: number; resetAt: number }>();

  return {
    limit: async (id: string) => {
      const now = Date.now();
      const entry = store.get(id);
      if (!entry || now >= entry.resetAt) {
        store.set(id, { count: 1, resetAt: now + windowMs });
        return { success: true, limit, remaining: limit - 1, reset: Math.ceil((now + windowMs) / 1000) };
      }
      entry.count++;
      if (entry.count > limit) {
        return { success: false, limit, remaining: 0, reset: Math.ceil(entry.resetAt / 1000) };
      }
      return { success: true, limit, remaining: limit - entry.count, reset: Math.ceil(entry.resetAt / 1000) };
    },
  } as Ratelimit;
}

let inMemoryWebhookLimiter: Ratelimit | null = null;

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

/**
 * Proof upload: 5 per minute per IP (public, unauthenticated)
 */
export function getProofUploadLimiter(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "1 m"),
    analytics: true,
    prefix: "ratelimit:proof",
  });
}

/**
 * Oracle API: 60 per minute per IP (public, cost-sensitive)
 */
export function getOracleLimiter(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    analytics: true,
    prefix: "ratelimit:oracle",
  });
}

/**
 * Paystack webhook: 200 per minute per IP (Paystack retries + bursts).
 * Falls back to in-memory limiter when Upstash is unavailable (per-process).
 */
export function getWebhookLimiter(): Ratelimit {
  const redis = getRedis();
  if (redis) {
    return new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(200, "1 m"),
      analytics: true,
      prefix: "ratelimit:webhook",
    });
  }
  if (!inMemoryWebhookLimiter) inMemoryWebhookLimiter = createInMemoryWebhookLimiter();
  return inMemoryWebhookLimiter;
}

/**
 * Create tag: 10 per minute per user (authenticated)
 */
export function getCreateTagLimiter(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "1 m"),
    analytics: true,
    prefix: "ratelimit:createtag",
  });
}

/** Get a stable identifier for rate limiting (IP from headers or fallback). */
export async function getClientIdentifier(): Promise<string> {
  const { headers } = await import("next/headers");
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const realIp = h.get("x-real-ip");
  const ip = forwarded?.split(",")[0]?.trim() || realIp || "unknown";
  return ip;
}

export async function checkRateLimit(
  limiter: Ratelimit | null,
  identifier: string,
): Promise<{ success: true } | { success: false; message: string }> {
  if (!limiter) return { success: true }; // No limiter configured = allow
  const { success, limit, remaining, reset } = await limiter.limit(identifier);
  if (success) return { success: true };
  return {
    success: false,
    message: "Too many requests. Please try again later.",
  };
}
