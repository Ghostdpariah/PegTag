// src/app/actions/tags.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type CurrencyCode, type PegTagData } from "@/lib/pegtag";
import { revalidatePath } from "next/cache";
import { calculateSecurePrice } from "./oracle";
import { logLockAction } from "./analytics";

type CreateTagResponse =
  | { success: true; tag: PegTagData }
  | { success: false; message: string; limitReached?: boolean };

function generateShortId(length = 6) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++)
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}

/**
 * ⚡ CREATE ACTION (Enforces Manifesto Rule I.2: Atomic Enclosure)
 */
export async function createPegTagAction(data: {
  productName: string;
  costInput: number;
  margin: number;
  validityMinutes: number;
  uiMode: "protected" | "manual";
  currentRate: number;
  pegCurrency: CurrencyCode;
  riskScore: number; // Injected by Layer 3 (UI)
  includeVat?: boolean; // Nigeria VAT 7.5% — only for VAT-registered businesses
}): Promise<CreateTagResponse> {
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
    if (!user) throw new Error("Unauthorized");

    // 1. SECURE CALCULATION (Server-Side verification)
    const { finalPrice } = await calculateSecurePrice(
      data.costInput,
      data.margin,
      data.currentRate,
      data.uiMode === "protected",
      data.includeVat ?? false,
    );

    const tagId = `TAG-${generateShortId()}`;
    const lockId = `LOCK-${generateShortId()}`;

    // 2. CREATE ASSET (Tags are UNLIMITED)
    const { error: tagError } = await supabaseAdmin.from("tags").insert({
      id: tagId,
      merchant_id: user.id,
      product_name: data.productName,
      input_cost: data.costInput,
      margin: data.margin,
      peg_currency: data.pegCurrency,
    });

    if (tagError) throw new Error("Asset Creation Failed");

    // 3. CREATE LIABILITY (Atomic Lock & Credit Deduction)
    const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc(
      "atomic_create_lock",
      {
        p_lock_id: lockId,
        p_tag_id: tagId,
        p_merchant_id: user.id,
        p_final_price: finalPrice,
        p_fx_rate: data.currentRate,
        p_risk_score: data.riskScore,
        p_validity_mins: data.validityMinutes,
      },
    );

    if (rpcError) throw new Error("Transaction Enclosure Failed");

    // 3b. Persist VAT status for customer-facing tag
    await supabaseAdmin
      .from("price_locks")
      .update({ includes_vat: data.includeVat ?? false })
      .eq("id", lockId);

    // 4. HANDLE LIMITS
    if (rpcData.success === false && rpcData.message === "LIMIT_REACHED") {
      return {
        success: false,
        message: "No Lock Credits Remaining.",
        limitReached: true,
      };
    }

    // 5. Telemetry: LOCK event (Scan → Lock → Payment Start)
    await logLockAction(lockId);

    revalidatePath("/dashboard");
    revalidatePath("/history");

    return {
      success: true,
      tag: {
        id: lockId,
        tagId: tagId,
        productName: data.productName,
        finalPrice,
        costInput: data.costInput,
        margin: data.margin,
        pegCurrency: data.pegCurrency,
        protectionMode: data.uiMode,
        validUntil: new Date(
          Date.now() + data.validityMinutes * 60000,
        ).toISOString(),
        createdAt: new Date().toISOString(),
        riskScoreSnapshot: data.riskScore,
        fxRateSnapshot: data.currentRate,
        includesVat: data.includeVat ?? false,
      },
    };
  } catch (err) {
    console.error("Create Tag Action Failed:", err);
    return { success: false, message: "System Error. Transaction Aborted." };
  }
}

export async function deletePegTagAction(lockId: string) {
  try {
    // We only delete the Liability (Lock), we never delete the Asset (Tag) to preserve the Data Moat.
    await supabaseAdmin.from("lock_events").delete().eq("lock_id", lockId);
    const { error } = await supabaseAdmin
      .from("price_locks")
      .delete()
      .eq("id", lockId);
    if (error) throw error;

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, message: "Could not modify ledger." };
  }
}
