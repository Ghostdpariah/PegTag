/**
 * Pure logic for verify page: which payment UI to show (Paystack vs manual bank + upload).
 * Extracted for unit testing and single source of truth.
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

  const hasBankDetails =
    lockPaymentMethod === "MANUAL" &&
    !!merchant.bank_name &&
    !!merchant.bank_account_number &&
    !!merchant.bank_account_name;

  const showPaystack =
    (lockPaymentMethod === "PAYSTACK" || isRestricted) && merchantHasPaystack;
  const expectsPaystackButNotConnected =
    lockPaymentMethod === "PAYSTACK" && !merchantHasPaystack;
  const showManualUpload = lockPaymentMethod === "MANUAL";

  return {
    showManualUpload,
    showPaystack,
    expectsPaystackButNotConnected,
    hasBankDetails,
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
