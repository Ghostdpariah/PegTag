// src/lib/pegtag.ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// --- UTILS ---
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNaira(amount: number) {
  const formatted = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return formatted.replace(/₦/, "₦ ");
}

export function formatTagDate(dateInput: string | Date) {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const timeString = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Lagos",
  }).format(date);
  return `${timeString} WAT`;
}

/** Sentinel: valid_until > now + 1 year means validity not started (buyer hasn't opened link) */
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** Hours after valid_until that manual proof upload is still accepted (buyer paid but forgot to upload) */
export const PROOF_GRACE_HOURS = 24;

/** % movement from tag rate to current market rate before we notify merchant (stale rate) */
export const VOLATILITY_THRESHOLD_PCT = 3;

/** Compute % diff between snapshot rate and current rate. Returns null if NGN or invalid. */
export function getVolatilityPct(
  snapshotRate: number,
  currentRate: number,
  pegCurrency: string,
): number | null {
  if (pegCurrency === "NGN" || snapshotRate <= 0 || currentRate <= 0) return null;
  return Math.abs(currentRate - snapshotRate) / snapshotRate * 100;
}

/** Volatility with direction: up = market rose (current > snapshot), down = market fell. */
export function getVolatilityInfo(
  snapshotRate: number,
  currentRate: number,
  pegCurrency: string,
): { pct: number; direction: "up" | "down" } | null {
  const pct = getVolatilityPct(snapshotRate, currentRate, pegCurrency);
  if (pct == null || snapshotRate <= 0 || currentRate <= 0) return null;
  const direction = currentRate > snapshotRate ? "up" : "down";
  return { pct, direction };
}
export const PROOF_GRACE_MS = PROOF_GRACE_HOURS * 60 * 60 * 1000;

export function getValidityStatus(validUntilStr: string, validityMinutes?: number | null) {
  const now = new Date();
  const validUntil = new Date(validUntilStr);
  const isNotStarted = validUntil.getTime() - now.getTime() > ONE_YEAR_MS;

  if (isNotStarted) {
    return {
      isValid: true,
      label: "Awaiting buyer",
      variant: "not_started" as const,
      color: "text-amber-600 bg-amber-50",
      isNotStarted: true,
      validityMinutes: validityMinutes ?? undefined,
    };
  }
  const isValid = now < validUntil;
  return {
    isValid,
    label: isValid ? "Active" : "Expired",
    variant: isValid ? ("active" as const) : ("expired" as const),
    color: isValid ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50",
    isNotStarted: false,
  };
}

// --- MANIFESTO-COMPLIANT TYPES ---
export type CurrencyCode = "USD" | "GBP" | "EUR" | "CNY" | "NGN";
export type PricingMode = "protected" | "manual";
export type IntegrityStatus = "GOOD" | "WARNING" | "RESTRICTED";
export type LockStatus =
  | "ACTIVE"
  | "PENDING_VERIFICATION"
  | "PAID"
  | "EXPIRED"
  | "DISPUTED"
  | "CANCELLED";

export interface PegTagData {
  id: string; // Lock ID
  tagId: string; // Asset ID
  productName: string;
  finalPrice: number;
  costInput: number;
  margin: number;
  pegCurrency: CurrencyCode;
  protectionMode: PricingMode;
  validUntil: string;
  validityMinutes?: number | null;
  createdAt: string;
  riskScoreSnapshot: number; // IMMUTABLE
  fxRateSnapshot: number; // IMMUTABLE
  trustScoreSnapshot?: number; // Merchant trust at lock creation (0–100)
  includesVat?: boolean; // true = VAT inclusive, false = VAT exclusive
  useBrandedTag?: boolean; // true = show merchant branding, false = PegTag branding
  priceNegotiable?: boolean; // true = buyer can request different price before locking
  viewCount?: number; // number of times verify page was opened (buyer interest)
  status?: LockStatus; // from DB when available (ACTIVE, PAID, EXPIRED, etc.)
}

export function mapDatabaseToPegTag(lockRow: any, tagRow: any): PegTagData {
  const tag = tagRow == null ? null : Array.isArray(tagRow) ? tagRow[0] : tagRow;
  if (!tag) throw new Error("mapDatabaseToPegTag: tag row is required");
  return {
    id: lockRow.id,
    tagId: lockRow.tag_id,
    productName: tag.product_name,
    finalPrice: Number(lockRow.final_price),
    costInput: Number(tag.input_cost),
    margin: Number(tag.margin),
    pegCurrency: tag.peg_currency as CurrencyCode,
    protectionMode:
      lockRow.payment_method === "PAYSTACK" ? "protected" : "manual",
    validUntil: lockRow.valid_until,
    validityMinutes: lockRow.validity_minutes ?? null,
    createdAt: lockRow.created_at,
    riskScoreSnapshot: lockRow.risk_score_snapshot,
    fxRateSnapshot: lockRow.fx_rate_snapshot,
    trustScoreSnapshot:
      lockRow.trust_score_snapshot != null
        ? Number(lockRow.trust_score_snapshot)
        : undefined,
    includesVat: lockRow.includes_vat ?? false,
    useBrandedTag: lockRow.use_branded_tag ?? true,
    priceNegotiable: lockRow.price_negotiable ?? false,
    viewCount: lockRow.view_count != null ? Number(lockRow.view_count) : 0,
    status: lockRow.status as LockStatus | undefined,
  };
}

/**
 * Tag creation & verify flow (for review):
 * - Create: Calculator uiMode (protected|manual) → createPegTagAction → paymentMethod = PAYSTACK iff tier allows and uiMode===protected, else MANUAL. Bank details required for MANUAL.
 * - Lock is stored with payment_method; verify page reads it and shows Paystack vs manual (bank + upload) accordingly. Manual tags always show manual flow; "requires Paystack" only when lock is PAYSTACK and merchant not connected.
 * - updatePegTagPriceAction: preserves payment_method (only updates final_price, fx_rate_snapshot). Refresh only when validity not started.
 * - uploadManualProofAction: sets status PENDING_VERIFICATION and payment_method MANUAL (idempotent for already-MANUAL locks).
 * - verifyLockPaymentAction: on Paystack success sets status PAID and payment_method PAYSTACK.
 */
