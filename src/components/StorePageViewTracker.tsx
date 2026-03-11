"use client";

import { useEffect } from "react";

/**
 * Phase 5: Fire-and-forget store page view for cohort analytics.
 * Calls /api/analytics/store-view when the store page mounts.
 */
export function StorePageViewTracker({ merchantId }: { merchantId: string }) {
  useEffect(() => {
    if (!merchantId) return;
    fetch("/api/analytics/store-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merchant_id: merchantId }),
    }).catch(() => {
      // Silent fail - analytics should not block or alert the user
    });
  }, [merchantId]);
  return null;
}
