"use server";

// 🔒 THE BLACK BOX (Server Side Only)
// This configuration lives on the server and is never sent to the browser.
// Competitors cannot inspect this to see our buffer logic.
const ORACLE_CONFIG = {
  SAFETY_BUFFER: 1.015, // 1.5% Slippage protection
  // Nigeria VAT: 7.5% per Finance Act 2020. Only applicable if merchant is VAT-registered.
  VAT_RATE: 0.075,
};

/**
 * The Core Logic.
 * Shared by the Preview (Calculator) and the Commit (Create Tag).
 * @param marginMode - "on_cost": add % to cost. "on_price": % of sale price is profit.
 */
export async function calculateSecurePrice(
  cost: number,
  margin: number,
  rate: number,
  isProtected: boolean,
  includeVat = false,
  marginMode: "on_cost" | "on_price" = "on_cost",
) {
  let effectiveRate = rate;

  if (isProtected) {
    effectiveRate = rate * ORACLE_CONFIG.SAFETY_BUFFER;
  }

  const baseCostNaira = cost * effectiveRate;

  let priceBeforeVat: number;
  if (marginMode === "on_cost") {
    priceBeforeVat = baseCostNaira * (1 + margin / 100);
  } else {
    if (margin >= 100) throw new Error("Margin on price must be less than 100%");
    priceBeforeVat = baseCostNaira / (1 - margin / 100);
  }

  if (includeVat) {
    priceBeforeVat = priceBeforeVat * (1 + ORACLE_CONFIG.VAT_RATE);
  }

  const finalPrice = Math.ceil(priceBeforeVat / 100) * 100;

  return {
    finalPrice,
    usedRate: effectiveRate,
  };
}

/**
 * 🟢 CLIENT ACTION: Called by Calculator.tsx
 * allows the frontend to ask "What would the price be?" without knowing the formula.
 */
export async function consultOracleAction(
  cost: number,
  margin: number,
  rate: number,
  uiMode: "protected" | "manual",
  includeVat = false,
  marginMode: "on_cost" | "on_price" = "on_cost",
) {
  try {
    const { finalPrice } = await calculateSecurePrice(
      cost,
      margin,
      rate,
      uiMode === "protected",
      includeVat,
      marginMode,
    );

    return { success: true, price: finalPrice };
  } catch (error) {
    return { success: false, price: 0 };
  }
}
