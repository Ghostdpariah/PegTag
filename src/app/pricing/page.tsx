"use client";

import { motion } from "framer-motion";
import {
  Check,
  X,
  Zap,
  Crown,
  Building2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { cn } from "@/lib/utils";

const FEATURES_BY_TIER: Record<
  SubscriptionTier,
  { text: string; included: boolean; comingSoon?: boolean }[]
> = {
  free: [
    { text: "Unlimited Tag Creation", included: true },
    { text: "Anti-Griefing Logic", included: true },
    { text: "Volatility Report", included: false },
    { text: "5 tags", included: true },
    { text: "10 Minute Duration", included: true },
    { text: "Auto-Verify (Paystack)", included: false },
    { text: "Logo", included: false },
    { text: "Analytics", included: false },
    { text: "API Access", included: false },
  ],
  starter: [
    { text: "Everything in Free Trial, plus:", included: true },
    { text: "Volatility Report", included: true },
    { text: "50 tags", included: true },
    { text: "Overage: ₦150/tag", included: true },
    { text: "20 Minute Duration", included: true },
    { text: "Auto-Verify (Paystack)", included: true },
    { text: "Logo", included: true },
    { text: "Dashboard Analytics (no export)", included: true },
    { text: "Full Data Export", included: false },
    { text: "API Access", included: false },
    { text: "Email Support", included: true },
  ],
  growth: [
    { text: "Everything in Starter, plus:", included: true },
    { text: "Custom Branding", included: true },
    { text: "250 tags", included: true },
    { text: "Overage: ₦100/tag", included: true },
    { text: "45 Minute Duration", included: true },
    { text: "Analytics + Audit Export", included: true },
    { text: "B2B Invoices & Bulk Pricing", included: true },
    { text: "Full Data Export", included: false },
    { text: "API Access", included: false },
    { text: "Priority Support", included: true },
  ],
  business: [{ text: "Coming soon", included: true, comingSoon: true }],
};

export default function PricingPage() {
  const tiers = Object.values(PRICING_TIERS) as Array<
    (typeof PRICING_TIERS)[SubscriptionTier]
  >;

  const getIcon = (key: string) => {
    switch (key) {
      case "free":
        return ShieldCheck;
      case "starter":
        return Zap;
      case "growth":
        return Crown;
      case "business":
        return Building2;
      default:
        return ShieldCheck;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-slate-900 mb-4">
            Simple, Transparent{" "}
            <span className="text-orange-600">Protection</span>
          </h1>
          <p className="text-lg text-slate-500">
            Start for free. Upgrade when your volume demands automation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {tiers.map((tier, i) => {
            const Icon = getIcon(tier.key);
            const isStarter = tier.key === "starter";
            const features = FEATURES_BY_TIER[tier.key] || [];

            const FeatureItem = ({
              included,
              text,
              isHeader = false,
              comingSoon = false,
            }: {
              included: boolean;
              text: string;
              isHeader?: boolean;
              comingSoon?: boolean;
            }) => (
              <li
                className={cn(
                  "flex items-start gap-3 text-sm font-medium",
                  isHeader && "font-bold text-slate-500 pt-1",
                  comingSoon && "text-slate-500 italic",
                )}
              >
                {comingSoon ? (
                  <span className="w-4 shrink-0" />
                ) : !isHeader ? (
                  included ? (
                    <Check
                      className={cn(
                        "w-4 h-4 shrink-0 mt-0.5",
                        isStarter ? "text-orange-400" : "text-emerald-500",
                      )}
                    />
                  ) : (
                    <X className="w-4 h-4 shrink-0 mt-0.5 text-slate-300" />
                  )
                ) : (
                  <span className="w-4 shrink-0" />
                )}
                <span
                  className={cn(
                    included ? "text-slate-700" : "text-slate-400",
                    isHeader && "text-orange-600",
                    comingSoon && "text-slate-500",
                  )}
                >
                  {text}
                </span>
              </li>
            );

            return (
              <motion.div
                key={tier.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className={cn(
                  "flex flex-col p-6 rounded-3xl border-2 transition-all duration-300 relative bg-white",
                  tier.popular
                    ? "border-orange-400 shadow-xl shadow-orange-100/50 scale-[1.02] z-10"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-lg",
                )}
              >
                {tier.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 bg-orange-500 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-md">
                      {tier.badge === "Most Popular" && <Sparkles className="w-3 h-3" />}
                      {tier.badge}
                    </span>
                  </div>
                )}
                {tier.key === "business" && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center bg-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                      Coming soon
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center mb-4",
                      tier.popular ? "bg-orange-50" : "bg-slate-100",
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-5 h-5",
                        tier.popular ? "text-orange-600" : "text-slate-600",
                      )}
                    />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">
                    {tier.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">
                    {tier.tagline}
                  </p>
                  <div className="flex items-baseline gap-1 mt-3">
                    <span className="text-3xl font-black text-slate-900">
                      {tier.price === 0
                        ? "₦0"
                        : tier.price === -1
                          ? "Custom"
                          : `₦${tier.price.toLocaleString()}`}
                    </span>
                    {tier.price >= 0 && tier.price > 0 && (
                      <span className="text-sm font-medium text-slate-400">
                        /{tier.priceLabel}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="space-y-2 mb-8 flex-1">
                  {features.map((f, idx) => (
                    <FeatureItem
                      key={idx}
                      included={f.included}
                      text={f.text}
                      isHeader={f.text.startsWith("Everything in")}
                      comingSoon={f.comingSoon}
                    />
                  ))}
                </ul>

                {tier.key === "business" ? (
                  <Button
                    variant="outline"
                    disabled
                    className="mt-auto w-full h-12 rounded-xl font-bold border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                  >
                    Coming soon
                  </Button>
                ) : (
                  <Link href={`/auth?tier=${tier.key}`} className="mt-auto block">
                    <Button
                      variant={tier.popular ? "default" : "outline"}
                      className={cn(
                        "w-full h-12 rounded-xl font-bold transition-all duration-200",
                        tier.popular
                          ? "bg-orange-600 hover:bg-orange-700 hover:scale-[1.02] text-white border-0 shadow-md"
                          : "border-slate-200 hover:border-slate-900 hover:bg-slate-50 hover:scale-[1.02]",
                      )}
                    >
                      {tier.ctaText}
                    </Button>
                  </Link>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
