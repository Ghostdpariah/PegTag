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
 * @param includeVat - If true, applies 7.5% VAT on top of margin-inclusive price. Only for VAT-registered businesses.
 */
export async function calculateSecurePrice(
  cost: number,
  margin: number,
  rate: number,
  isProtected: boolean,
  includeVat = false,
) {
  let effectiveRate = rate;

  if (isProtected) {
    // Apply the "Secret Sauce"
    effectiveRate = rate * ORACLE_CONFIG.SAFETY_BUFFER;
  }

  // 1. Convert to Naira base
  const baseCostNaira = cost * effectiveRate;

  // 2. Apply User Margin
  let priceBeforeVat = baseCostNaira * (1 + margin / 100);

  // 3. Apply VAT (Nigeria: 7.5%) — only if merchant is VAT-registered
  if (includeVat) {
    priceBeforeVat = priceBeforeVat * (1 + ORACLE_CONFIG.VAT_RATE);
  }

  // 4. Rounding Strategy (Nearest 100 for clean pricing)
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
) {
  try {
    const { finalPrice } = await calculateSecurePrice(
      cost,
      margin,
      rate,
      uiMode === "protected",
      includeVat,
    );

    return { success: true, price: finalPrice };
  } catch (error) {
    return { success: false, price: 0 };
  }
}
