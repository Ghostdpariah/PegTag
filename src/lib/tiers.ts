// src/lib/tiers.ts

export type SubscriptionTier = "free" | "starter" | "growth" | "business";

export const PRICING_TIERS = {
  free: {
    key: "free",
    name: "Free Trial",
    price: 0,
    locks: 5,
    lockLabel: "Lifetime Locks",
    overageFee: 0,
    durationMax: 10,
    paymentMethod: "manual", // Forced Manual
    branding: "pegtag",
    analytics: false,
    support: "Community",
  },
  starter: {
    key: "starter",
    name: "Starter",
    price: 5000,
    locks: 50,
    lockLabel: "Locks / Month",
    overageFee: 150,
    durationMax: 20,
    paymentMethod: "paystack", // Unlock Paystack
    branding: "custom_logo",
    analytics: "views",
    support: "Email Support",
  },
  growth: {
    key: "growth",
    name: "Growth",
    price: 20000,
    locks: 250,
    lockLabel: "Locks / Month",
    overageFee: 100,
    durationMax: 45,
    paymentMethod: "paystack",
    branding: "white_label", // Remove PegTag Logo
    analytics: "volatility",
    support: "Priority Support",
  },
  business: {
    key: "business",
    name: "Business",
    price: -1, // Contact Sales
    locks: 999999,
    lockLabel: "Custom Volume",
    overageFee: 0, // Negotiated
    durationMax: 60,
    paymentMethod: "api",
    branding: "white_label",
    analytics: "full_export",
    support: "Dedicated Manager",
  },
};
