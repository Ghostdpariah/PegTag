"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type CurrencyCode, type PegTagData } from "@/lib/pegtag";
import { revalidatePath } from "next/cache";
// ✅ IMPORT THE NEW SECURE LOGIC
import { calculateSecurePrice } from "@/app/actions/oracle";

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
 * ⚡ CREATE ACTION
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

    // ✅ SECURE CALCULATION (Server Side)
    // We do NOT trust the client's math. We recalculate here.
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
