// src/app/actions/tags.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCreateTagLimiter, checkRateLimit } from "@/lib/rate-limit";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type CurrencyCode, type PegTagData } from "@/lib/pegtag";
import { revalidatePath } from "next/cache";
import { calculateSecurePrice } from "./oracle";
import { getPaystackChargeAmount } from "@/lib/paystack-fee";
import { logLockAction } from "./analytics";
import { fetchLiveRate } from "@/lib/pricing";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { logSecurityEvent } from "@/lib/security-log";
import { createTagSchema, deleteLockSchema } from "@/lib/validations";
import { getCreateTagBlockers, getPaymentMethod } from "@/lib/create-tag-rules";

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
  marginMode?: "on_cost" | "on_price";
  validityMinutes: number;
  uiMode: "protected" | "manual"; // FX: protected = rate locked, manual = unprotected
  paymentMethod?: "PAYSTACK" | "MANUAL"; // When provided (from modal), used for payment; else derived from tier + uiMode
  currentRate: number;
  pegCurrency: CurrencyCode;
  riskScore: number; // Injected by Layer 3 (UI)
  includeVat?: boolean; // Nigeria VAT 7.5% — only for VAT-registered businesses
  useBrandedTag?: boolean; // Starter+: true = branded, false = PegTag. Free tier always PegTag.
  priceNegotiable?: boolean; // If true, buyer can request different price before locking.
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
      return { success: false, message: "Session expired. Please sign in again." };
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
      marginMode: data.marginMode ?? "on_cost",
      validityMinutes: data.validityMinutes,
      uiMode: data.uiMode,
      paymentMethod: data.paymentMethod,
      currentRate: data.currentRate,
      pegCurrency: data.pegCurrency,
      riskScore: data.riskScore,
      includeVat: data.includeVat,
      useBrandedTag: data.useBrandedTag,
      priceNegotiable: data.priceNegotiable ?? false,
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid input.";
      await logSecurityEvent({ eventType: "create_tag", userId: user.id, outcome: "blocked", metadata: { reason: "validation", msg } });
      return { success: false, message: msg };
    }

    const { productName, costInput, margin, validityMinutes } = parsed.data;
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("subscription_tier, bank_name, bank_account_number, bank_account_name, logo_url, business_name, integrity_status, paystack_public_key")
      .eq("id", user.id)
      .single();
    const tier = (merchant?.subscription_tier as SubscriptionTier) || "free";

    const resolvedPaymentMethod =
      parsed.data.paymentMethod ?? getPaymentMethod(tier, parsed.data.uiMode);
    const blocker = getCreateTagBlockers(
      merchant ?? null,
      parsed.data.uiMode,
      resolvedPaymentMethod,
    );
    if (blocker.blocked) {
      return { success: false, message: blocker.message };
    }

    // Never persist PAYSTACK if merchant has no key (all tiers): verify page would show "requires Paystack" otherwise.
    const merchantHasPaystack = !!((merchant?.paystack_public_key ?? "") as string).trim();
    const effectivePaymentMethod =
      resolvedPaymentMethod === "PAYSTACK" && !merchantHasPaystack ? "MANUAL" : resolvedPaymentMethod;

    // Branded tag requires logo or business name — don't fallback to PegTag silently
    const useBrandedTagRequested = tier !== "free" && (parsed.data.useBrandedTag ?? true);
    if (useBrandedTagRequested) {
      const hasLogoOrName = !!(merchant?.logo_url || merchant?.business_name?.trim());
      if (!hasLogoOrName) {
        return {
          success: false,
          message: "Set your logo or business name in Brand Settings to use a branded tag, or switch to PegTag branding.",
        };
      }
    }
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
    // Paystack fee (1.5% + ₦100) applies ONLY to Paystack tags. Manual tags: no fee — merchant receives basePrice.
    let finalPrice: number;
    const { finalPrice: basePrice } = await calculateSecurePrice(
      costInput,
      margin,
      validatedRate,
      parsed.data.uiMode === "protected",
      parsed.data.includeVat ?? false,
      parsed.data.marginMode ?? "on_cost",
    );
    if (effectivePaymentMethod === "PAYSTACK") {
      finalPrice = getPaystackChargeAmount(basePrice).amountToCharge;
    } else {
      finalPrice = basePrice; // Manual: no fee
    }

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

    if (rpcData?.success === false) {
      return { success: false, message: rpcData?.message ?? "Failed to create tag." };
    }

    // 3a. Persist VAT status, payment method, branding, and negotiability for customer-facing tag
    const useBrandedTag = tier === "free" ? false : (parsed.data.useBrandedTag ?? true);
    const priceNegotiable = parsed.data.priceNegotiable ?? false;
    const { error: updateMetaError } = await supabaseAdmin
      .from("price_locks")
      .update({
        includes_vat: parsed.data.includeVat ?? false,
        payment_method: effectivePaymentMethod,
        use_branded_tag: useBrandedTag,
        price_negotiable: priceNegotiable,
      })
      .eq("id", lockId);
    if (updateMetaError) {
      console.error("Create Tag: failed to persist payment_method/branding", updateMetaError);
      return { success: false, message: "Could not save tag settings. Please try again." };
    }

    // 5. Telemetry: tag created (buyer "lock" = when they start payment window)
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
        protectionMode: effectivePaymentMethod === "PAYSTACK" ? "protected" : "manual",
        validUntil: validUntilSentinel,
        validityMinutes,
        createdAt: new Date().toISOString(),
        riskScoreSnapshot: parsed.data.riskScore,
        fxRateSnapshot: validatedRate,
        includesVat: parsed.data.includeVat ?? false,
        useBrandedTag,
        priceNegotiable,
        viewCount: 0,
      },
    };
  } catch (err) {
    console.error("Create Tag Action Failed:", err);
    return { success: false, message: "Something went wrong. Please try again." };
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
    if (!user) return { success: false, message: "Session expired. Please sign in again." };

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

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Update tag price to current market rate. Only when validity has not started
 * (buyer has not opened verify link). Recalculates from stored cost/margin.
 */
export async function updatePegTagPriceAction(lockId: string) {
  try {
    const parsed = deleteLockSchema.safeParse({ lockId: String(lockId || "").trim() });
    if (!parsed.success) {
      await logSecurityEvent({
        eventType: "update_tag_price",
        outcome: "blocked",
        resource: lockId,
        metadata: { reason: "invalid_format" },
      });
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
    if (!user) return { success: false, message: "Session expired. Please sign in again." };

    const { data: lock, error: lockError } = await supabaseAdmin
      .from("price_locks")
      .select(
        `
        merchant_id,
        valid_until,
        status,
        tag_id,
        includes_vat,
        payment_method,
        tags (
          input_cost,
          margin,
          peg_currency
        )
      `,
      )
      .eq("id", id)
      .single();

    if (lockError || !lock || lock.merchant_id !== user.id) {
      await logSecurityEvent({
        eventType: "update_tag_price",
        userId: user.id,
        resource: id,
        outcome: "denied",
        metadata: { reason: "ownership" },
      });
      return { success: false, message: "Lock not found or access denied." };
    }

    const tagsRow = lock.tags;
    const tag = Array.isArray(tagsRow) ? tagsRow[0] : tagsRow;
    const tagData = tag as { input_cost: number; margin: number; peg_currency: string } | null;
    if (!tagData) return { success: false, message: "Tag data missing." };

    const validUntil = new Date(lock.valid_until);
    const isNotStarted = validUntil.getTime() - Date.now() > ONE_YEAR_MS;
    if (!isNotStarted) {
      return {
        success: false,
        message: "Cannot refresh: buyer has already opened this link. Create a new tag instead.",
      };
    }

    if (lock.status !== "ACTIVE") {
      return { success: false, message: "Cannot refresh: lock is no longer active." };
    }

    const pegCurrency = tagData.peg_currency;
    const oracleResult = await fetchLiveRate(pegCurrency);
    const serverRate = oracleResult.rate;
    if (!serverRate || serverRate <= 0) {
      return { success: false, message: "Exchange rate unavailable. Please try again." };
    }

    const isProtected = lock.payment_method === "PAYSTACK";
    const includeVat = lock.includes_vat ?? false;
    const { finalPrice: basePrice } = await calculateSecurePrice(
      Number(tagData.input_cost),
      Number(tagData.margin),
      serverRate,
      isProtected,
      includeVat,
      "on_cost",
    );
    const finalPrice =
      lock.payment_method === "PAYSTACK"
        ? getPaystackChargeAmount(basePrice).amountToCharge
        : basePrice;

    const { error: updateError } = await supabaseAdmin
      .from("price_locks")
      .update({ final_price: finalPrice, fx_rate_snapshot: serverRate })
      .eq("id", id);

    if (updateError) throw updateError;

    revalidatePath("/dashboard");
    revalidatePath("/history");
    return { success: true, message: "Price refreshed." };
  } catch (err) {
    console.error("Update Tag Price Failed:", err);
    return { success: false, message: "Could not refresh price. Please try again." };
  }
}
