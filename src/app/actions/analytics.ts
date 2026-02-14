// src/app/actions/analytics.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";

/**
 * Manifesto II.1: Scan must be Read-Only. No database writes on QR scan.
 * logScanAction removed to comply.
 */

/**
 * Log PAYMENT_START when buyer initiates payment (Paystack or manual upload).
 * Part of Scan → Lock → Payment Start telemetry.
 */
export async function logPaymentStartAction(
  lockId: string,
  method: "PAYSTACK" | "MANUAL",
) {
  try {
    await supabaseAdmin.from("lock_events").insert({
      lock_id: lockId,
      event_type: "PAYMENT_START",
      metadata: { method },
    });
    return { success: true };
  } catch (error) {
    console.error("Analytics Error:", error);
    return { success: false };
  }
}

/**
 * Log LOCK event when merchant creates a price lock.
 * Call from createPegTagAction after successful atomic_create_lock.
 */
export async function logLockAction(lockId: string) {
  try {
    await supabaseAdmin.from("lock_events").insert({
      lock_id: lockId,
      event_type: "LOCK",
    });
    return { success: true };
  } catch (error) {
    console.error("Analytics Error:", error);
    return { success: false };
  }
}
