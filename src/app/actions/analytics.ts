// src/app/actions/analytics.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";

export async function logScanAction(lockId: string, userAgent: string) {
  try {
    // 1. Log the Scan Event (Telemetry)
    await supabaseAdmin.from("lock_events").insert({
      lock_id: lockId,
      event_type: "SCAN",
      metadata: { ua: userAgent },
    });

    // 2. Increment Merchant Stats (Optional optimization for fast dashboards)
    // We can do this lazily or via triggers, but a direct insert is safest for now.

    return { success: true };
  } catch (error) {
    console.error("Analytics Error:", error);
    // Fail silently to not break user experience
    return { success: false };
  }
}
