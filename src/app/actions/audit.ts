"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Export lock_events for a merchant (Audit View - Layer 4).
 * Returns CSV string for download.
 */
export async function exportLockEventsAction(): Promise<
  { success: true; csv: string } | { success: false; message: string }
> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Unauthorized" };

    const { data: locks } = await supabaseAdmin
      .from("price_locks")
      .select("id")
      .eq("merchant_id", user.id);

    const lockIds = (locks || []).map((l) => l.id);
    if (lockIds.length === 0) {
      return {
        success: true,
        csv: "lock_id,event_type,metadata,timestamp\n",
      };
    }

    const { data: events } = await supabaseAdmin
      .from("lock_events")
      .select("lock_id, event_type, metadata, created_at")
      .in("lock_id", lockIds)
      .order("created_at", { ascending: true });

    const headers = "lock_id,event_type,metadata,timestamp\n";
    const rows = (events || []).map(
      (e) =>
        `${e.lock_id},${e.event_type},"${JSON.stringify(e.metadata || {}).replace(/"/g, '""')}",${e.created_at}`,
    );
    const csv = headers + rows.join("\n");

    return { success: true, csv };
  } catch (error) {
    console.error("Audit export error:", error);
    return { success: false, message: "Export failed" };
  }
}
