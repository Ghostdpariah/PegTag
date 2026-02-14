// src/lib/pegtag.ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// --- UTILS ---
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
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

export function getValidityStatus(validUntilStr: string) {
  const now = new Date();
  const validUntil = new Date(validUntilStr);
  const isValid = now < validUntil;

  return {
    isValid,
    label: isValid ? "Active" : "Expired",
    variant: isValid ? ("active" as const) : ("expired" as const),
    color: isValid ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50",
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
  createdAt: string;
  riskScoreSnapshot: number; // IMMUTABLE
  fxRateSnapshot: number; // IMMUTABLE
  trustScoreSnapshot?: number; // Merchant trust at lock creation (0–100)
  includesVat?: boolean; // true = VAT inclusive, false = VAT exclusive
}

export function mapDatabaseToPegTag(lockRow: any, tagRow: any): PegTagData {
  return {
    id: lockRow.id,
    tagId: lockRow.tag_id,
    productName: tagRow.product_name,
    finalPrice: Number(lockRow.final_price),
    costInput: Number(tagRow.input_cost),
    margin: Number(tagRow.margin),
    pegCurrency: tagRow.peg_currency as CurrencyCode,
    protectionMode:
      lockRow.payment_method === "PAYSTACK" ? "protected" : "manual",
    validUntil: lockRow.valid_until,
    createdAt: lockRow.created_at,
    riskScoreSnapshot: lockRow.risk_score_snapshot,
    fxRateSnapshot: lockRow.fx_rate_snapshot,
    trustScoreSnapshot:
      lockRow.trust_score_snapshot != null
        ? Number(lockRow.trust_score_snapshot)
        : undefined,
    includesVat: lockRow.includes_vat ?? false,
  };
}
