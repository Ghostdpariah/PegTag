"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type CurrencyCode, type PegTagData } from "@/lib/pegtag";
import { revalidatePath } from "next/cache";
import { calculateSecurePrice } from "./oracle";

// --- TYPES ---
type CreateTagResponse =
  | { success: true; tag: PegTagData }
  | { success: false; message: string };

// --- HELPER: Generate Short ID ---
function generateShortId(length = 6) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `PEG-${result}`;
}

// --- ACTION 1: CREATE TAG ---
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
    // 1. Get Current User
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

    // ---------------------------------------------------------
    // 🛑 CREDIT CHECK LOGIC (UPDATED)
    // ---------------------------------------------------------
    if (user) {
      // A. Get their current credit balance
      const { data: creditRow } = await supabase
        .from("credits")
        .select("balance")
        .eq("user_id", user.id)
        .single();

      const balance = creditRow?.balance || 0;

      // B. Define Limit based on Balance
      // ✅ FIX: Pro = 50, Free = 0 (Must pay to use)
      const isPro = balance > 5;
      const MAX_TAGS = isPro ? 50 : 0;

      // C. Count how many ACTIVE tags they already have
      const { count } = await supabase
        .from("price_locks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

      const currentTagCount = count || 0;

      // ✅ FIX: Strict check (>= 0 catches new users immediately)
      if (currentTagCount >= MAX_TAGS) {
        return {
          success: false,
          // This specific string triggers the modal in client.tsx
          message: "LIMIT_REACHED",
        };
      }
    }
    // ---------------------------------------------------------

    // 2. 🔒 SECURE CALCULATION (Server Side)
    const { finalPrice } = await calculateSecurePrice(
      data.costInput,
      data.margin,
      data.currentRate,
      data.uiMode === "protected",
    );

    // 3. Prepare Data
    const shortId = generateShortId();
    const now = new Date();
    const validUntil = new Date(now.getTime() + data.validityMinutes * 60000);

    // 4. Insert into Database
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

    // 5. Refresh History UI
    revalidatePath("/history");
    revalidatePath("/dashboard");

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

// --- ACTION 2: DELETE TAG ---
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
