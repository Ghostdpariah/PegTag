/**
 * Single source of truth for PegTag price calculation.
 * Used by the Calculator (UI) and create/oracle actions (server) so money math is identical.
 *
 * - On cost: profit = margin% of cost. price = cost × (1 + margin/100).
 * - On price: profit = margin% of selling price. price = cost / (1 - margin/100).
 * - FX protected: we apply a safety buffer to the rate so the fixed price covers slippage.
 * - Unprotected (manual): we use the rate as-is (oracle or user-entered).
 */

export const SAFETY_BUFFER = 1.015; // 1.5% slippage protection for FX protected
export const VAT_RATE = 0.075; // Nigeria 7.5% (Finance Act 2020)

export type MarginMode = "on_cost" | "on_price";

/**
 * Compute final selling price in Naira.
 * @param totalCost - Cost in peg currency (e.g. USD or NGN)
 * @param rate - FX rate (NGN per 1 unit of peg currency). Use 1 for NGN.
 * @param isProtected - If true, rate is multiplied by SAFETY_BUFFER
 */
export function computeFinalPrice(
  totalCost: number,
  margin: number,
  rate: number,
  isProtected: boolean,
  includeVat: boolean,
  marginMode: MarginMode,
): number {
  const effRate = isProtected ? rate * SAFETY_BUFFER : rate;
  const baseCostNaira = totalCost * effRate;
  let price: number;
  if (marginMode === "on_cost") {
    price = baseCostNaira * (1 + margin / 100);
  } else {
    if (margin >= 100) return 0;
    price = baseCostNaira / (1 - margin / 100);
  }
  if (includeVat) price *= 1 + VAT_RATE;
  return Math.ceil(price / 100) * 100;
}

/**
 * Effective rate used (after buffer if protected). For display only.
 */
export function getEffectiveRate(rate: number, isProtected: boolean): number {
  return isProtected ? rate * SAFETY_BUFFER : rate;
}

/**
 * Reverse: derive margin % from a given final price.
 */
export function computeMarginFromFinalPrice(
  finalPrice: number,
  totalCost: number,
  rate: number,
  isProtected: boolean,
  includeVat: boolean,
  marginMode: MarginMode,
): number {
  const effRate = isProtected ? rate * SAFETY_BUFFER : rate;
  const baseCostNaira = totalCost * effRate;
  const vatMult = includeVat ? 1 + VAT_RATE : 1;
  const costBase = baseCostNaira * vatMult;
  if (costBase <= 0) return 0;
  if (finalPrice <= 0) return 0;
  if (marginMode === "on_cost") {
    return (finalPrice / costBase - 1) * 100;
  }
  return (1 - costBase / finalPrice) * 100;
}

/**
 * Profit in Naira from final price and cost (for display).
 */
export function computeProfitNaira(
  finalPrice: number,
  totalCost: number,
  rate: number,
  isProtected: boolean,
  marginMode: MarginMode,
): number {
  const effRate = isProtected ? rate * SAFETY_BUFFER : rate;
  const baseCostNaira = totalCost * effRate;
  return Math.max(0, finalPrice - baseCostNaira);
}
