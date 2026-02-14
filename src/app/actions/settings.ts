// src/app/actions/settings.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function updateMerchantSettingsAction(formData: FormData) {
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

  // 1. Fetch Current Tier
  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("subscription_tier")
    .eq("id", user.id)
    .single();

  // 🔒 ENFORCEMENT: Block Free Tier (Starter+ can customize)
  if (!merchant || merchant.subscription_tier === "free") {
    return {
      success: false,
      message: "Upgrade to Starter to customize branding.",
    };
  }

  const tier = merchant.subscription_tier;
  const canEditColor = tier === "growth" || tier === "business";
  const canEditBusinessName = tier === "starter" || tier === "growth" || tier === "business";
  const brandColor = formData.get("brandColor") as string | null;
  const businessName = formData.get("businessName") as string | null;
  const logoFile = formData.get("logo") as File;

  let logoUrl = undefined;

  try {
    // 2. Handle Logo Upload (Starter+)
    if (logoFile && logoFile.size > 0) {
      if (logoFile.size > 2 * 1024 * 1024)
        throw new Error("Logo must be under 2MB");

      const fileName = `${user.id}-${Date.now()}.png`;
      const { data, error } = await supabaseAdmin.storage
        .from("logos")
        .upload(fileName, logoFile, { contentType: "image/png", upsert: true });

      if (error) throw error;
      logoUrl = data.path;
    }

    // 3. Update Merchant Profile
    const updateData: Record<string, unknown> = {};
    if (logoUrl) updateData.logo_url = logoUrl;
    if (canEditColor && brandColor) updateData.brand_color = brandColor;
    if (canEditBusinessName) updateData.business_name = businessName?.trim() || null;

    if (Object.keys(updateData).length === 0) {
      return { success: true };
    }

    const { error: dbError } = await supabaseAdmin
      .from("merchants")
      .update(updateData)
      .eq("id", user.id);

    if (dbError) throw dbError;

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    console.error("Settings Error:", error);
    return { success: false, message: error.message || "Update failed" };
  }
}
