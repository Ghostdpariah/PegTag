/**
 * PAYMENT ARCHITECTURE — PegTag Legal & Compliance Boundary
 *
 * CRITICAL RULE: Lock/tag payments MUST use merchant's Paystack only.
 * Platform Paystack (PAYSTACK_SECRET_KEY, NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY)
 * is used ONLY for subscription upgrades.
 *
 * Fund flows:
 * - Lock payment: Buyer → Merchant's Paystack → Merchant's bank (PegTag never touches funds)
 * - Subscription: Merchant → Platform Paystack → PegTag (platform revenue)
 *
 * @see PAYMENT_ARCHITECTURE.md
 * @see COMPLIANCE.md
 */

/** Lock IDs (e.g. LOCK-A1B2C3) — used as Paystack reference for tag payments */
export const LOCK_ID_PATTERN = /^LOCK-[A-Z0-9]{6,12}$/;

/** Reference format used for subscription payments — never collides with lock ID */
export const SUBSCRIPTION_REFERENCE_PATTERN = /^SUB-\d{10,15}$/;

export function isLockPaymentReference(reference: string | undefined): boolean {
  return !!reference && LOCK_ID_PATTERN.test(reference);
}

export function isSubscriptionReference(reference: string | undefined): boolean {
  return !!reference && SUBSCRIPTION_REFERENCE_PATTERN.test(reference);
}
