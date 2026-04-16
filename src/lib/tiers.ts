// src/lib/tiers.ts
// Pricing model - exact match to product spec

export type SubscriptionTier = "free" | "starter" | "growth" | "business";

export interface TierConfig {
  key: SubscriptionTier;
  name: string;
  tagline: string;
  price: number; // -1 = Custom
  priceLabel: string; // "forever" | "month"
  locks: number;
  lockLabel: string;
  overageFee: number;
  overageLabel: string;
  durationMax: number;
  paymentMethod: "manual" | "paystack" | "api";
  branding: "pegtag" | "custom_logo" | "logo_colors" | "white_label";
  analytics: false | "views" | "volatility" | "full_export";
  priceChangeNotifications: boolean; // Stale rate alerts, in-app + email (Free: no, paid: yes)
  canExportAudit?: boolean; // Growth+ can export audit logs
  hasB2B?: boolean; // Growth only: invoices, bulk/wholesale, VAT settings
  seats: "single" | "multiple";
  support: string;
  ctaText: string;
  popular?: boolean;
  badge?: string; // e.g. "Most Popular", "Best Value"
}

export const PRICING_TIERS: Record<SubscriptionTier, TierConfig> = {
  free: {
    key: "free",
    name: "Free Trial",
    tagline: "For testing the waters.",
    price: 0,
    priceLabel: "forever",
    locks: 5,
    lockLabel: "Active Locks",
    overageFee: 0,
    overageLabel: "Stops working at limit",
    durationMax: 10,
    paymentMethod: "manual",
    branding: "pegtag",
    analytics: false,
    priceChangeNotifications: false,
    seats: "single",
    support: "No support",
    ctaText: "Start Free",
  },
  starter: {
    key: "starter",
    name: "Starter",
    tagline: "For instagram vendors.",
    price: 5000,
    priceLabel: "mo",
    locks: 50,
    lockLabel: "Active Locks",
    overageFee: 150,
    overageLabel: "₦150 per extra lock",
    durationMax: 20,
    paymentMethod: "paystack",
    branding: "custom_logo",
    analytics: "views",
    priceChangeNotifications: true,
    seats: "single",
    support: "Email Support",
    ctaText: "Get Starter",
    popular: true,
    badge: "Most Popular",
  },
  growth: {
    key: "growth",
    name: "Growth",
    tagline: "Best value above 100 locks/mo.",
    price: 15000,
    priceLabel: "mo",
    locks: 250,
    lockLabel: "Active Locks",
    overageFee: 100,
    overageLabel: "₦100 per extra lock",
    durationMax: 45,
    paymentMethod: "paystack",
    branding: "logo_colors",
    analytics: "volatility",
    priceChangeNotifications: true,
    canExportAudit: true,
    hasB2B: true,
    seats: "single",
    support: "Priority Support",
    ctaText: "Go Growth",
    badge: "Best Value",
  },
  business: {
    key: "business",
    name: "Business",
    tagline: "For enterprise teams.",
    price: -1,
    priceLabel: "custom",
    locks: 999999,
    lockLabel: "Unlimited Active Locks",
    overageFee: 0,
    overageLabel: "Negotiated overage",
    durationMax: 60,
    paymentMethod: "api",
    branding: "white_label",
    analytics: "full_export",
    priceChangeNotifications: true,
    canExportAudit: true,
    seats: "multiple",
    support: "Dedicated Manager",
    ctaText: "Contact Sales",
  },
};

export function tierHasPriceChangeNotifications(
  tier: SubscriptionTier | string | null | undefined,
): boolean {
  const normalized = (tier ?? "free") as SubscriptionTier;
  return PRICING_TIERS[normalized]?.priceChangeNotifications ?? false;
}
