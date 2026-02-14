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
  canExportAudit?: boolean; // Growth+ can export audit logs
  seats: "single" | "multiple";
  support: string;
  ctaText: string;
  popular?: boolean;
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
    seats: "single",
    support: "Community Support",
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
    seats: "single",
    support: "Email Support",
    ctaText: "Get Starter",
    popular: true,
  },
  growth: {
    key: "growth",
    name: "Growth",
    tagline: "For volume importers.",
    price: 20000,
    priceLabel: "mo",
    locks: 250,
    lockLabel: "Active Locks",
    overageFee: 100,
    overageLabel: "₦100 per extra lock",
    durationMax: 45,
    paymentMethod: "paystack",
    branding: "logo_colors",
    analytics: "volatility",
    canExportAudit: true,
    seats: "single",
    support: "Priority Support",
    ctaText: "Go Growth",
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
    canExportAudit: true,
    seats: "multiple",
    support: "Dedicated Manager",
    ctaText: "Contact Sales",
  },
};
