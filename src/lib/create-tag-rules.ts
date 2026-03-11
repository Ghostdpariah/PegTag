/**
 * Pure rules for tag creation: payment method and RESTRICTED-merchant blockers.
 * Extracted for unit testing and single source of truth.
 *
 * Manual transfer (payment method) can be used in both FX protected and unprotected modes.
 * FX mode = whether the rate is fixed for the payment window (protected) or used at creation only (unprotected).
 * Payment method = how the buyer pays: Paystack or manual transfer (bank + upload).
 */

import type { SubscriptionTier } from "@/lib/tiers";

export type PaymentMethod = "PAYSTACK" | "MANUAL";

export interface MerchantForCreate {
  subscription_tier?: string | null;
  integrity_status?: string | null;
  paystack_public_key?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_name?: string | null;
}

/**
 * Derives payment method from tier and UI choice when not explicitly provided.
 * PAYSTACK only when tier allows (starter/growth/business) and user chose protected.
 */
export function getPaymentMethod(
  tier: SubscriptionTier,
  uiMode: "protected" | "manual",
): PaymentMethod {
  const tierAllowsPaystack =
    tier === "starter" || tier === "growth" || tier === "business";
  return tierAllowsPaystack && uiMode === "protected" ? "PAYSTACK" : "MANUAL";
}

export type CreateTagBlocker =
  | { blocked: true; message: string }
  | { blocked: false };

/**
 * Returns the first blocker that prevents tag creation, or { blocked: false }.
 * paymentMethod: when provided (e.g. from modal), use it; else derive from getPaymentMethod(tier, uiMode).
 * Order: RESTRICTED + manual → RESTRICTED + no Paystack → PAYSTACK + no key → MANUAL + no bank details.
 */
export function getCreateTagBlockers(
  merchant: MerchantForCreate | null,
  uiMode: "protected" | "manual",
  paymentMethod?: PaymentMethod,
): CreateTagBlocker {
  if (!merchant) return { blocked: false };

  const tier = (merchant.subscription_tier as SubscriptionTier) || "free";
  const isRestricted = (merchant.integrity_status as string) === "RESTRICTED";
  const hasPaystack = !!((merchant.paystack_public_key as string) || "").trim();
  const effectivePayment =
    paymentMethod ?? getPaymentMethod(tier, uiMode);

  if (isRestricted && effectivePayment === "MANUAL") {
    return {
      blocked: true,
      message:
        "Manual verification is disabled for your account. Connect Paystack in Settings to create tags.",
    };
  }
  if (isRestricted && !hasPaystack) {
    return {
      blocked: true,
      message: "Connect Paystack in Settings to create tags.",
    };
  }

  if (effectivePayment === "PAYSTACK" && !hasPaystack) {
    return {
      blocked: true,
      message: "Configure Paystack in Settings to create Paystack tags.",
    };
  }
  if (effectivePayment === "MANUAL") {
    const hasBankDetails = !!(
      merchant.bank_name &&
      merchant.bank_account_number &&
      merchant.bank_account_name
    );
    if (!hasBankDetails) {
      return {
        blocked: true,
        message: "Add bank details to receive manual payments.",
      };
    }
  }

  return { blocked: false };
}
