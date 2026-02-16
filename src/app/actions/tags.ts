// src/app/actions/tags.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCreateTagLimiter, checkRateLimit } from "@/lib/rate-limit";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type CurrencyCode, type PegTagData } from "@/lib/pegtag";
import { revalidatePath } from "next/cache";
import { calculateSecurePrice } from "./oracle";
import { logLockAction } from "./analytics";
import { fetchLiveRate } from "@/lib/pricing";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { logSecurityEvent } from "@/lib/security-log";
import { createTagSchema, deleteLockSchema } from "@/lib/validations";

type CreateTagResponse =
  | { success: true; tag: PegTagData }
  | { success: false; message: string; limitReached?: boolean };

function generateShortId(length = 10) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++)
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}

const RATE_TOLERANCE = 0.1;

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
  useBrandedTag?: boolean; // Starter+: true = branded, false = PegTag. Free tier always PegTag.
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
    if (!user) {
      await logSecurityEvent({ eventType: "create_tag", outcome: "denied", metadata: { reason: "unauthorized" } });
      throw new Error("Unauthorized");
    }

    const limiter = getCreateTagLimiter();
    const limitResult = await checkRateLimit(limiter, user.id);
    if (!limitResult.success) {
      await logSecurityEvent({ eventType: "create_tag", userId: user.id, outcome: "blocked", metadata: { reason: "rate_limit" } });
      return { success: false, message: limitResult.message };
    }

    const parsed = createTagSchema.safeParse({
      productName: data.productName,
      costInput: data.costInput,
      margin: data.margin,
      validityMinutes: data.validityMinutes,
      uiMode: data.uiMode,
      currentRate: data.currentRate,
      pegCurrency: data.pegCurrency,
      riskScore: data.riskScore,
      includeVat: data.includeVat,
      useBrandedTag: data.useBrandedTag,
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid input.";
      await logSecurityEvent({ eventType: "create_tag", userId: user.id, outcome: "blocked", metadata: { reason: "validation", msg } });
      return { success: false, message: msg };
    }

    const { productName, costInput, margin, validityMinutes } = parsed.data;
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();
    const tier = (merchant?.subscription_tier as SubscriptionTier) || "free";
    const maxValidity = PRICING_TIERS[tier].durationMax;
    if (validityMinutes > maxValidity) {
      return {
        success: false,
        message: `Validity must be between 10 and ${maxValidity} minutes for your plan.`,
      };
    }

    // 1. RATE VALIDATION: Never trust client-supplied rate. Fetch authoritative rate from oracle.
    const oracleResult = await fetchLiveRate(parsed.data.pegCurrency);
    const serverRate = oracleResult.rate;
    if (!serverRate || serverRate <= 0) {
      return { success: false, message: "Exchange rate unavailable. Please try again." };
    }
    const rateTolerance = RATE_TOLERANCE;
    const minRate = serverRate * (1 - rateTolerance);
    const maxRate = serverRate * (1 + rateTolerance);
    const validatedRate =
      parsed.data.currentRate >= minRate && parsed.data.currentRate <= maxRate
        ? parsed.data.currentRate
        : serverRate;

    // 2. SECURE CALCULATION (Server-Side)
    const { finalPrice } = await calculateSecurePrice(
      costInput,
      margin,
      validatedRate,
      parsed.data.uiMode === "protected",
      parsed.data.includeVat ?? false,
    );

    const tagId = `TAG-${generateShortId()}`;
    const lockId = `LOCK-${generateShortId()}`;

    // 2. CREATE ASSET (Tags are UNLIMITED)
    const { error: tagError } = await supabaseAdmin.from("tags").insert({
      id: tagId,
      merchant_id: user.id,
      product_name: productName,
      input_cost: costInput,
      margin: margin,
      peg_currency: parsed.data.pegCurrency,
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
        p_fx_rate: validatedRate,
        p_risk_score: parsed.data.riskScore,
        p_validity_mins: validityMinutes,
      },
    );

    if (rpcError) throw new Error("Transaction Enclosure Failed");

    // 3a. Handle limit reached — return before UPDATE (lock was never created)
    if (rpcData?.success === false && rpcData?.message === "LIMIT_REACHED") {
      return {
        success: false,
        message: "No Lock Credits Remaining.",
        limitReached: true,
      };
    }

    // 3b. Persist VAT status, payment method, and branding choice for customer-facing tag
    // Free tier: restricted to MANUAL only (server-side enforcement)
    const tierAllowsPaystack = tier === "starter" || tier === "growth" || tier === "business";
    const paymentMethod =
      tierAllowsPaystack && parsed.data.uiMode === "protected" ? "PAYSTACK" : "MANUAL";
    const useBrandedTag = tier === "free" ? false : (parsed.data.useBrandedTag ?? true);
    await supabaseAdmin
      .from("price_locks")
      .update({
        includes_vat: parsed.data.includeVat ?? false,
        payment_method: paymentMethod,
        use_branded_tag: useBrandedTag,
      })
      .eq("id", lockId);

    // 5. Telemetry: LOCK event (Scan → Lock → Payment Start)
    await logLockAction(lockId);

    revalidatePath("/dashboard");
    revalidatePath("/history");

    // validUntil sentinel (2099) = validity starts when buyer opens verify link
    const validUntilSentinel = "2099-12-31T23:59:59.000Z";

    return {
      success: true,
      tag: {
        id: lockId,
        tagId: tagId,
        productName,
        finalPrice,
        costInput,
        margin,
        pegCurrency: parsed.data.pegCurrency,
        protectionMode: paymentMethod === "PAYSTACK" ? "protected" : "manual",
        validUntil: validUntilSentinel,
        validityMinutes,
        createdAt: new Date().toISOString(),
        riskScoreSnapshot: parsed.data.riskScore,
        fxRateSnapshot: validatedRate,
        includesVat: parsed.data.includeVat ?? false,
        useBrandedTag,
        viewCount: 0,
      },
    };
  } catch (err) {
    console.error("Create Tag Action Failed:", err);
    return { success: false, message: "System Error. Transaction Aborted." };
  }
}

export async function deletePegTagAction(lockId: string) {
  try {
    const parsed = deleteLockSchema.safeParse({ lockId: String(lockId || "").trim() });
    if (!parsed.success) {
      await logSecurityEvent({ eventType: "delete_lock", outcome: "blocked", resource: lockId, metadata: { reason: "invalid_format" } });
      return { success: false, message: "Invalid lock ID." };
    }
    const id = parsed.data.lockId;
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Unauthorized" };

    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("merchant_id")
      .eq("id", id)
      .single();

    if (!lock || lock.merchant_id !== user.id) {
      await logSecurityEvent({ eventType: "delete_lock", userId: user.id, resource: id, outcome: "denied", metadata: { reason: "ownership" } });
      return { success: false, message: "Lock not found or access denied." };
    }

    await supabaseAdmin.from("lock_events").delete().eq("lock_id", id);
    const { error } = await supabaseAdmin
      .from("price_locks")
      .delete()
      .eq("id", id);
    if (error) throw error;

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    return { success: false, message: "Could not modify ledger." };
  }
}
