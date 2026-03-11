"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type AutoRefreshRules = {
  enabled: boolean;
  thresholdPct: number | null;
  scheduleUtc: string | null;
};

export async function getAutoRefreshRulesAction(): Promise<
  { success: true; rules: AutoRefreshRules } | { success: false; message: string }
> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Unauthorized" };

    const { data, error } = await supabaseAdmin
      .from("merchants")
      .select("auto_refresh_enabled, auto_refresh_threshold_pct, auto_refresh_schedule_utc")
      .eq("id", user.id)
      .single();

    if (error || !data) {
      return { success: false, message: error?.message ?? "Merchant not found." };
    }

    const scheduleUtc = data.auto_refresh_schedule_utc;
    const rules: AutoRefreshRules = {
      enabled: !!data.auto_refresh_enabled,
      thresholdPct:
        data.auto_refresh_threshold_pct != null ? Number(data.auto_refresh_threshold_pct) : null,
      scheduleUtc:
        scheduleUtc != null ? String(scheduleUtc).slice(0, 5) : null,
    };
    return { success: true, rules };
  } catch (e) {
    console.error("getAutoRefreshRules", e);
    return { success: false, message: "Failed to load rules." };
  }
}

export async function updateAutoRefreshRulesAction(rules: {
  enabled: boolean;
  thresholdPct: number | null;
  scheduleUtc: string | null;
}): Promise<{ success: true } | { success: false; message: string }> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Unauthorized" };

    if (rules.thresholdPct != null && (rules.thresholdPct < 0 || rules.thresholdPct > 100)) {
      return { success: false, message: "Threshold must be between 0 and 100%." };
    }
    let scheduleUtc: string | null = null;
    if (rules.scheduleUtc != null && rules.scheduleUtc.trim() !== "") {
      const match = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/.exec(rules.scheduleUtc.trim());
      if (!match) return { success: false, message: "Schedule time must be HH:MM (e.g. 09:00) in Nigerian time." };
      scheduleUtc = `${match[1].padStart(2, "0")}:${match[2]}:00`;
    }

    const { error } = await supabaseAdmin
      .from("merchants")
      .update({
        auto_refresh_enabled: rules.enabled,
        auto_refresh_threshold_pct: rules.thresholdPct,
        auto_refresh_schedule_utc: scheduleUtc,
      })
      .eq("id", user.id);

    if (error) return { success: false, message: error.message };
    revalidatePath("/dashboard");
    return { success: true };
  } catch (e) {
    console.error("updateAutoRefreshRules", e);
    return { success: false, message: "Failed to save rules." };
  }
}
