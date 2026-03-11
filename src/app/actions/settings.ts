// src/app/actions/settings.ts
// Stores merchant Paystack keys (secret encrypted). Used for lock payments only.
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { encryptPaystackSecret } from "@/lib/encryption";

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Update failed";
}

export async function updateMerchantSettingsAction(formData: FormData) {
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

    // 1. Fetch Current Tier
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();

    if (!merchant) return { success: false, message: "Merchant not found." };

    const tier = merchant.subscription_tier;
    const canEditColor = tier === "growth" || tier === "business";
    const canEditBusinessName = true; // All tiers can configure store name
    const canEditPaystackKey = tier === "starter" || tier === "growth" || tier === "business";

    // Free tier: only business name is editable; block logo/color/paystack
    const isFreeTier = tier === "free";
    const brandColor = formData.get("brandColor") as string | null;
    const businessName = formData.get("businessName") as string | null;
    const profileSlugRaw = (formData.get("profileSlug") as string)?.trim() || null;
    const contactWhatsappRaw = (formData.get("contactWhatsapp") as string)?.trim() || null;
    const storeBlurbRaw = (formData.get("storeBlurb") as string)?.trim() || null;
    const vatNumberRaw = (formData.get("vatNumber") as string)?.trim() || null;
    const businessAddressRaw = (formData.get("businessAddress") as string)?.trim() || null;
    const paystackPublicKey = (formData.get("paystackPublicKey") as string)?.trim() || null;
    const paystackSecretKey = (formData.get("paystackSecretKey") as string)?.trim() || null;
    const logoField = formData.get("logo");
    const logoFile =
      logoField && typeof logoField === "object" && "size" in logoField && "type" in logoField
        ? (logoField as File)
        : null;
    const removeLogo = formData.get("removeLogo") === "1" || formData.get("removeLogo") === "true";

    let logoUrl: string | null | undefined = undefined; // undefined = no change, null = clear
    // 2. Handle Logo: remove (Starter+) or upload (Starter+)
    if (!isFreeTier) {
      if (removeLogo) {
        logoUrl = null;
      } else if (logoFile && logoFile.size > 0) {
        if (logoFile.size > 3 * 1024 * 1024)
          return { success: false, message: "Logo must be under 3MB" };

        const ext = (logoFile.type === "image/jpeg" || logoFile.type === "image/jpg") ? "jpg" : "png";
        const contentType = logoFile.type === "image/jpeg" || logoFile.type === "image/jpg" ? "image/jpeg" : "image/png";
        const fileName = `${user.id}-${Date.now()}.${ext}`;
        const { data, error } = await supabaseAdmin.storage
          .from("logos")
          .upload(fileName, logoFile, { contentType, upsert: true });

        if (error) {
          console.error("Settings logo upload error:", error);
          return { success: false, message: error.message ?? "Logo upload failed" };
        }
        logoUrl = data.path;
      }
    }

    // Profile slug: link-in-bio URL (all tiers). Lowercase, a-z0-9 and hyphen only, 3–30 chars.
    let profileSlug: string | null = null;
    if (profileSlugRaw !== null) {
      if (profileSlugRaw === "") {
        profileSlug = null;
      } else {
        const normalized = profileSlugRaw.toLowerCase().replace(/[^a-z0-9-]/g, "");
        if (normalized.length < 3) return { success: false, message: "Link name must be at least 3 characters." };
        if (normalized.length > 30) return { success: false, message: "Link name must be 30 characters or less." };
        if (!/^[a-z][a-z0-9-]*$/.test(normalized)) return { success: false, message: "Link name must start with a letter." };
        profileSlug = normalized;
      }
    }

    // Contact WhatsApp: optional. Store phone (digits only) or full wa.me URL.
    let contactWhatsapp: string | null = null;
    if (contactWhatsappRaw !== null) {
      if (contactWhatsappRaw === "") {
        contactWhatsapp = null;
      } else if (/^https?:\/\//i.test(contactWhatsappRaw)) {
        if (!contactWhatsappRaw.startsWith("https://wa.me/") && !contactWhatsappRaw.startsWith("https://api.whatsapp.com/")) {
          return { success: false, message: "Contact link must be a WhatsApp link (wa.me or api.whatsapp.com)." };
        }
        contactWhatsapp = contactWhatsappRaw;
      } else {
        const digits = contactWhatsappRaw.replace(/\D/g, "");
        if (digits.length < 10) return { success: false, message: "Enter a valid phone number with country code (e.g. 2348012345678)." };
        contactWhatsapp = digits;
      }
    }

    // 3. Update Merchant Profile
    const updateData: Record<string, unknown> = {};
    if (logoUrl !== undefined) updateData.logo_url = logoUrl;
    if (canEditColor && brandColor) updateData.brand_color = brandColor;
    if (canEditBusinessName) updateData.business_name = businessName?.trim() || null;
    if (profileSlugRaw !== null) updateData.profile_slug = profileSlug;
    if (contactWhatsappRaw !== null) updateData.contact_whatsapp = contactWhatsapp;
    // Store blurb: short description for /s/[slug] (Phase 1). Max 200 chars.
    if (storeBlurbRaw !== null) {
      const blurb = storeBlurbRaw.length > 200 ? storeBlurbRaw.slice(0, 200) : storeBlurbRaw;
      updateData.store_blurb = blurb || null;
    }
    // B2B: VAT number and business address for invoices (Growth only)
    if ((tier === "growth") && vatNumberRaw !== null) updateData.vat_number = vatNumberRaw.length > 0 ? vatNumberRaw : null;
    if ((tier === "growth") && businessAddressRaw !== null) updateData.business_address = businessAddressRaw.length > 0 ? businessAddressRaw : null;
    if (canEditPaystackKey && !isFreeTier) {
      const hasPublic = !!paystackPublicKey;
      const hasSecret = !!paystackSecretKey;
      if (hasPublic && !/^pk_(test|live)_[a-zA-Z0-9]+$/.test(paystackPublicKey!)) {
        return { success: false, message: "Invalid Paystack public key (pk_test_... or pk_live_...)." };
      }
      if (hasSecret && !/^sk_(test|live)_[a-zA-Z0-9]+$/.test(paystackSecretKey!)) {
        return { success: false, message: "Invalid Paystack secret key (sk_test_... or sk_live_...)." };
      }
      if (hasPublic && !hasSecret) {
        // Updating only public key; keep existing secret
        updateData.paystack_public_key = paystackPublicKey;
      } else if (hasPublic && hasSecret) {
        updateData.paystack_public_key = paystackPublicKey;
        try {
          updateData.paystack_secret_key_encrypted = encryptPaystackSecret(paystackSecretKey!);
        } catch (e) {
          return { success: false, message: "Encryption failed. Check ENCRYPTION_KEY or PEGTAG_SECRET." };
        }
      } else if (!hasPublic) {
        // Clear both to disconnect
        updateData.paystack_public_key = null;
        updateData.paystack_secret_key_encrypted = null;
      }
    }

    if (Object.keys(updateData).length === 0) {
      return { success: true };
    }

    const { error: dbError } = await supabaseAdmin
      .from("merchants")
      .update(updateData)
      .eq("id", user.id);

    if (dbError) {
      console.error("Settings DB error:", dbError);
      if (dbError.code === "23505") return { success: false, message: "That link name is already taken. Try another." };
      return { success: false, message: dbError.message ?? "Update failed" };
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Settings Error:", error);
    return { success: false, message: toMessage(error) };
  }
}
