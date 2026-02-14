// src/lib/rate-limit.ts
// Upstash Redis rate limiting — degrades gracefully when env vars are missing

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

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
