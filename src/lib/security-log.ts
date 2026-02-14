"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";

type SecurityOutcome = "denied" | "failed" | "blocked";

interface SecurityEventInput {
  eventType: string;
  userId?: string | null;
  resource?: string | null;
  outcome: SecurityOutcome;
  metadata?: Record<string, unknown>;
}

/**
 * Log security-relevant events for forensics.
 * Failures are swallowed to avoid breaking the main flow.
 */
export async function logSecurityEvent(input: SecurityEventInput): Promise<void> {
  try {
    await supabaseAdmin.from("security_events").insert({
      event_type: input.eventType,
      user_id: input.userId || null,
      resource: input.resource || null,
      outcome: input.outcome,
      metadata: input.metadata || null,
    });
  } catch {
    // Do not throw; logging must not break the app
  }
}
