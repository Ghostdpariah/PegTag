/**
 * Pure logic for verify page: which payment UI to show (Paystack vs manual bank + upload).
 * Tier-agnostic: same rules for free/starter/growth/business. Manual tags (lock MANUAL or
 * fallback when PAYSTACK but no key + bank) always show manual flow when merchant has bank details.
 */

export interface VerifyPaymentFlagsInput {
  lockPaymentMethod: "MANUAL" | "PAYSTACK";
  merchant: {
    integrity_status?: string | null;
    paystack_public_key?: string | null;
    bank_name?: string | null;
    bank_account_number?: string | null;
    bank_account_name?: string | null;
  };
}

export interface VerifyPaymentFlags {
  showManualUpload: boolean;
  showPaystack: boolean;
  expectsPaystackButNotConnected: boolean;
  hasBankDetails: boolean;
  isRestricted: boolean;
}

export function getVerifyPaymentFlags(input: VerifyPaymentFlagsInput): VerifyPaymentFlags {
  const { lockPaymentMethod, merchant } = input;
  const isRestricted = merchant.integrity_status === "RESTRICTED";
  const merchantHasPaystack = !!((merchant.paystack_public_key ?? "") as string).trim();
  const merchantHasBankDetails =
    !!merchant.bank_name &&
    !!merchant.bank_account_number &&
    !!merchant.bank_account_name;

  const hasBankDetails =
    lockPaymentMethod === "MANUAL" && merchantHasBankDetails;

  // Defensive: if lock says PAYSTACK but merchant has no Paystack and has bank details,
  // treat as manual so buyer can pay (fixes manual tags stored as PAYSTACK or merchant disconnected).
  const effectiveManual =
    lockPaymentMethod === "MANUAL" ||
    (lockPaymentMethod === "PAYSTACK" && !merchantHasPaystack && merchantHasBankDetails);
  const showManualUpload = effectiveManual;
  const effectiveHasBankDetails = effectiveManual && merchantHasBankDetails;

  const showPaystack =
    (lockPaymentMethod === "PAYSTACK" || isRestricted) && merchantHasPaystack;
  // Only show "requires Paystack" when lock is Paystack, merchant has no key, and no bank fallback.
  const expectsPaystackButNotConnected =
    lockPaymentMethod === "PAYSTACK" && !merchantHasPaystack && !merchantHasBankDetails;

  return {
    showManualUpload,
    showPaystack,
    expectsPaystackButNotConnected,
    hasBankDetails: effectiveHasBankDetails,
    isRestricted,
  };
}

/** Normalize lock payment_method from DB (may be missing or lowercase). */
export function normalizeLockPaymentMethod(
  paymentMethod: string | null | undefined,
): "MANUAL" | "PAYSTACK" {
  const raw = (paymentMethod ?? "MANUAL").toString().toUpperCase();
  return raw === "PAYSTACK" ? "PAYSTACK" : "MANUAL";
}
