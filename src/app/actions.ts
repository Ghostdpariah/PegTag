"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type CurrencyCode, type PegTagData } from "@/lib/pegtag";
import { revalidatePath } from "next/cache";
import { calculateSecurePrice } from "@/app/actions/oracle";

// 1. DEFINE CONSTANTS
const LIMITS = {
  FREE: 0, // ✅ ENFORCED: 0 Free Tags (Must Upgrade)
  PRO: 50, // ✅ Standard Pro Limit
  INFLUENCER: 999999, // ✅ NEW: Effectively Unlimited for VIPs
};

type CreateTagResponse =
  | { success: true; tag: PegTagData }
  | { success: false; message: string };

function generateShortId(length = 6) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `PEG-${result}`;
}

/**
 * ⚡ CREATE ACTION (With Limit Check)
 */
export async function createPegTagAction(data: {
  productName: string;
  costInput: number;
  margin: number;
  validityMinutes: number;
  uiMode: "protected" | "manual";
  currentRate: number;
  pegCurrency: CurrencyCode;
}): Promise<CreateTagResponse> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 🛑 LIMIT CHECK START
    if (user) {
      // 1. Check User's Tier
      const { data: userLimit } = await supabaseAdmin
        .from("user_limits")
        .select("tier")
        .eq("user_id", user.id)
        .single();

      // Determine Limit based on Tier
      let maxTags = LIMITS.FREE; // Default to 0

      if (userLimit?.tier === "pro") {
        maxTags = LIMITS.PRO;
      } else if (userLimit?.tier === "influencer") {
        maxTags = LIMITS.INFLUENCER; // ✅ VIP Check
      }

      // 2. Count Active Tags
      const { count } = await supabaseAdmin
        .from("price_locks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

      if (count !== null && count >= maxTags) {
        return {
          success: false,
          message: "LIMIT_REACHED", // Triggers the modal
        };
      }
    }
    // 🛑 LIMIT CHECK END

    // ✅ SECURE CALCULATION
    const { finalPrice } = await calculateSecurePrice(
      data.costInput,
      data.margin,
      data.currentRate,
      data.uiMode === "protected",
    );

    const shortId = generateShortId();
    const now = new Date();
    const validUntil = new Date(now.getTime() + data.validityMinutes * 60000);

    const { error } = await supabaseAdmin.from("price_locks").insert({
      id: shortId,
      user_id: user?.id || null,
      product_name: data.productName,
      final_price: finalPrice,
      input_cost: data.costInput,
      margin: data.margin,
      peg_currency: data.pegCurrency,
      peg_rate: data.currentRate,
      ui_mode: data.uiMode,
      valid_until: validUntil.toISOString(),
      created_at: now.toISOString(),
      oracle_status: data.uiMode === "protected" ? "LIVE" : "MANUAL",
    });

    if (error) {
      console.error("Supabase Write Error:", error.message);
      throw new Error("Database operation failed");
    }

    revalidatePath("/history");

    return {
      success: true,
      tag: {
        id: shortId,
        productName: data.productName,
        finalPrice,
        costInput: data.costInput,
        margin: data.margin,
        pegCurrency: data.pegCurrency,
        protectionMode: data.uiMode,
        validUntil: validUntil.toISOString(),
        createdAt: now.toISOString(),
      },
    };
  } catch (err) {
    console.error("Create Tag Action Failed:", err);
    return {
      success: false,
      message: "Could not generate tag. Please check your connection.",
    };
  }
}

export async function deletePegTagAction(tagId: string) {
  try {
    const { error } = await supabaseAdmin
      .from("price_locks")
      .delete()
      .eq("id", tagId);

    if (error) throw error;

    revalidatePath("/history");
    return { success: true };
  } catch (err) {
    console.error("Delete Failed:", err);
    return { success: false, message: "Could not delete tag" };
  }
}

/**
 * 💳 PAYMENT VERIFICATION ACTION
 * Call this from the Frontend when Paystack says "Success"
 */
export async function verifyPaymentAction(reference: string) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, message: "User not logged in" };

  try {
    // 1. Verify with Paystack Server (Security Step)
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      },
    );

    const verifyData = await verifyRes.json();

    if (!verifyData.status || verifyData.data.status !== "success") {
      return { success: false, message: "Payment verification failed" };
    }

    // 2. Upgrade User in Database
    // We use 'upsert' to create OR update the row
    const { error } = await supabaseAdmin.from("user_limits").upsert(
      {
        user_id: user.id,
        tier: "pro", // ✅ Lowercase confirmed
        daily_count: 0,
      },
      { onConflict: "user_id" },
    );

    if (error) {
      console.error("Upgrade Error:", error);
      return {
        success: false,
        message: "Payment valid, but database update failed.",
      };
    }

    revalidatePath("/dashboard"); // Refresh UI
    return { success: true };
  } catch (error) {
    console.error("Payment Verification Error:", error);
    return { success: false, message: "System error during verification" };
  }
}
