/**
 * Paystack Nigeria local transaction fee (card, etc.):
 * 1.5% + ₦100 (₦100 waived for transactions under ₦2,500). Cap ₦2,000.
 * @see https://paystack.com/pricing, https://support.paystack.com/en/articles/2130306
 */

const RATE = 0.015;
const FLAT_NAIRA = 100;
const FLAT_WAIVED_UNDER_NAIRA = 2500;
const FEE_CAP_NAIRA = 2000;

/**
 * Fee Paystack deducts for a given charge amount (in Naira).
 */
export function paystackFeeForAmount(amountNaira: number): number {
  if (amountNaira <= 0) return 0;
  const flat = amountNaira >= FLAT_WAIVED_UNDER_NAIRA ? FLAT_NAIRA : 0;
  const fee = amountNaira * RATE + flat;
  return Math.min(fee, FEE_CAP_NAIRA);
}

export interface PaystackChargeResult {
  /** Amount to charge the buyer (Naira, rounded to 100) so merchant receives at least merchantReceivesNaira. */
  amountToCharge: number;
  /** Approximate fee Paystack will deduct (Naira). */
  feeNaira: number;
}

/**
 * Given what the merchant should receive (tag price in Naira), returns the amount
 * to charge the buyer so that after Paystack's deduction the merchant receives at least that amount.
 * Rounds amountToCharge up to the nearest 100 Naira.
 */
export function getPaystackChargeAmount(merchantReceivesNaira: number): PaystackChargeResult {
  if (merchantReceivesNaira <= 0) {
    return { amountToCharge: 0, feeNaira: 0 };
  }
  let amountToCharge: number;
  if (merchantReceivesNaira < FLAT_WAIVED_UNDER_NAIRA) {
    amountToCharge = Math.ceil(merchantReceivesNaira / (1 - RATE) / 100) * 100;
  } else {
    amountToCharge = Math.ceil((merchantReceivesNaira + FLAT_NAIRA) / (1 - RATE) / 100) * 100;
    const fee = paystackFeeForAmount(amountToCharge);
    if (fee >= FEE_CAP_NAIRA) {
      amountToCharge = Math.ceil((merchantReceivesNaira + FEE_CAP_NAIRA) / 100) * 100;
    }
  }
  const feeNaira = paystackFeeForAmount(amountToCharge);
  return { amountToCharge, feeNaira };
}

/**
 * Given the amount charged to the buyer, returns what the merchant receives after Paystack's fee.
 */
export function getMerchantReceivesFromCharge(amountChargedNaira: number): number {
  if (amountChargedNaira <= 0) return 0;
  return amountChargedNaira - paystackFeeForAmount(amountChargedNaira);
}
