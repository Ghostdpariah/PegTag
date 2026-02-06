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

  // We force "Africa/Lagos" so VPNs don't shift the time.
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

// --- TYPES ---

export type CurrencyCode = "USD" | "GBP" | "EUR" | "CNY" | "NGN";
export type PricingMode = "protected" | "manual";

export interface PegTagData {
  id: string;
  productName: string;
  finalPrice: number;
  costInput: number;
  margin: number;
  pegCurrency: CurrencyCode;
  protectionMode: PricingMode;
  validUntil: string;
  createdAt: string;
}

export function mapDatabaseToPegTag(row: any): PegTagData {
  return {
    id: row.id,
    productName: row.product_name,
    finalPrice: Number(row.final_price),
    costInput: Number(row.input_cost),
    margin: Number(row.margin),
    pegCurrency: row.peg_currency as CurrencyCode,
    protectionMode: row.ui_mode as PricingMode,
    validUntil: row.valid_until,
    createdAt: row.created_at,
  };
}

// ❌ DELETED: calculateTagPricing
// ❌ DELETED: BUFFER_CONFIG
// The logic is now hidden in src/app/actions/oracle.ts
