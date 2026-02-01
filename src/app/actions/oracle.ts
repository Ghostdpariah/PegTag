"use server";

// 🔒 THE BLACK BOX (Server Side Only)
// This configuration lives on the server and is never sent to the browser.
// Competitors cannot inspect this to see our buffer logic.
const ORACLE_CONFIG = {
  SAFETY_BUFFER: 1.015, // 1.5% Slippage protection
  // In V2, we can add more secret variables here (e.g. Volatility Index)
};

/**
 * The Core Logic.
 * Shared by the Preview (Calculator) and the Commit (Create Tag).
 */
export async function calculateSecurePrice(
  cost: number,
  margin: number,
  rate: number,
  isProtected: boolean,
) {
  let effectiveRate = rate;

  if (isProtected) {
    // Apply the "Secret Sauce"
    effectiveRate = rate * ORACLE_CONFIG.SAFETY_BUFFER;
  }

  // 1. Convert to Naira base
  const baseCostNaira = cost * effectiveRate;

  // 2. Apply User Margin
  const withMargin = baseCostNaira * (1 + margin / 100);

  // 3. Rounding Strategy (Nearest 100 for clean pricing)
  const finalPrice = Math.ceil(withMargin / 100) * 100;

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
) {
  try {
    const { finalPrice } = await calculateSecurePrice(
      cost,
      margin,
      rate,
      uiMode === "protected",
    );

    return { success: true, price: finalPrice };
  } catch (error) {
    return { success: false, price: 0 };
  }
}
