"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Check, X, Zap, Crown, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link"; // ✅ Optimized for Next.js navigation

type FeatureItem = string | { text: string; included: false };

const plans: Array<{
  tierKey: "free" | "starter" | "growth" | "business";
  name: string;
  price: string;
  period: string;
  description: string;
  cta: string;
  ctaVariant: "outline" | "default";
  popular: boolean;
  badge?: string; // e.g. "Most Popular", "Best Value"
  comingSoon?: boolean;
  features: FeatureItem[];
  icon: typeof Zap;
}> = [
  {
    tierKey: "free",
    name: "Free Trial",
    price: "₦0",
    period: "",
    description: "For testing the waters.",
    cta: "Start Free",
    ctaVariant: "outline",
    popular: false,
    features: [
      "5 Active Locks",
      "10 Minute Duration",
      "Trust & Integrity",
      "Manual transfer only (you approve proofs)",
      { text: "Auto-Verify (Paystack)", included: false },
      { text: "Logo", included: false },
      { text: "Analytics", included: false },
      { text: "Audit Export", included: false },
      { text: "API Access", included: false },
    ],
    icon: Zap,
  },
  {
    tierKey: "starter",
    name: "Starter",
    price: "₦5,000",
    period: "/mo",
    description: "For instagram vendors.",
    cta: "Get Starter",
    ctaVariant: "default",
    popular: true,
    badge: "Most Popular",
    features: [
      "Everything in Free Trial, plus:",
      "Volatility Report",
      "50 Active Locks",
      "Overage: ₦150/lock",
      "20 Minute Duration",
      "Optional Paystack (instant) or manual",
      "Logo",
      "Dashboard Analytics (no export)",
      { text: "API Access", included: false },
      "Email Support",
    ],
    icon: Zap,
  },
  {
    tierKey: "growth",
    name: "Growth",
    price: "₦15,000",
    period: "/mo",
    description: "Best value above 100 locks/mo. ₦50 less per extra lock.",
    cta: "Get Growth",
    ctaVariant: "default",
    popular: false,
    badge: "Best Value",
    features: [
      "Everything in Starter, plus:",
      "Custom Branding",
      "250 Active Locks",
      "Overage: ₦100/lock",
      "45 Minute Duration",
      "Analytics + Audit Export",
      "B2B Invoices & Bulk Pricing",
      { text: "API Access", included: false },
      "Priority Support",
    ],
    icon: Crown,
  },
  {
    tierKey: "business",
    name: "Business",
    price: "Custom",
    period: "",
    description: "For enterprise teams.",
    cta: "Coming soon",
    ctaVariant: "outline",
    popular: false,
    comingSoon: true,
    features: [
      "Everything in Growth, plus:",
      "Unlimited Active Locks",
      "60 Minute Duration",
      "Full Data Export",
      "API & Webhooks",
      "Dedicated Manager",
    ],
    icon: Building2,
  },
];

const PRICING_COPY = {
  default: {
    label: "Pricing",
    title: "Scale With Confidence",
    subtitle: "Start free, upgrade when you need more locks and automation.",
  },
  fx: {
    label: "Pricing",
    title: "Scale With Confidence",
    subtitle: "Start free. Upgrade when volume grows. Rate fixed at tag creation on every plan—your margin, protected.",
  },
} as const;

export function PricingSection({ variant = "default" }: { variant?: "default" | "fx" }) {
  const copy = PRICING_COPY[variant];
  return (
    <section id="pricing" className="py-20 sm:py-24 md:py-32 bg-secondary/50">
      <div className="container mx-auto px-4 sm:px-5 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            {copy.label}
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            {copy.title}
          </h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
            {copy.subtitle}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={cn(
                "relative bg-card rounded-3xl border overflow-hidden flex flex-col transition-all duration-300 hover:shadow-xl",
                (plan.popular || plan.badge)
                  ? "border-primary shadow-lg shadow-primary/10 scale-[1.02]"
                  : "border-border hover:border-primary/20",
              )}
            >
              {(plan.badge || plan.comingSoon) && (
                <div className={cn(
                  "text-center py-1.5 text-[10px] font-black uppercase tracking-widest",
                  plan.comingSoon ? "bg-slate-200 text-slate-600" : "bg-primary text-primary-foreground",
                )}>
                  {plan.comingSoon ? "Coming soon" : plan.badge}
                </div>
              )}

              <div className="p-8 flex-1 flex flex-col">
                {/* Header - centered on mobile */}
                <div className="mb-6 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
                      <plan.icon className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                      {plan.name}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-center md:justify-start gap-1">
                    <span className="text-4xl font-black tracking-tighter text-foreground">
                      {plan.price}
                    </span>
                    <span className="text-sm text-muted-foreground font-medium">
                      {plan.period}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 font-medium">
                    {plan.description}
                  </p>
                </div>

                {/* Features */}
                <div className="space-y-3 flex-1">
                  {plan.features.map((feature, idx) => {
                    const text = typeof feature === "string" ? feature : feature.text;
                    const included = typeof feature === "string" ? true : feature.included !== false;
                    const isHeader = typeof feature === "string" && feature.startsWith("Everything in");
                    return (
                      <div key={typeof feature === "string" ? feature : `${idx}-${text}`} className="flex items-start gap-2.5">
                        {isHeader ? (
                          <span className="text-xs font-bold text-primary shrink-0">+</span>
                        ) : included ? (
                          <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        ) : (
                          <X className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                        )}
                        <span
                          className={cn(
                            "text-sm",
                            isHeader && "font-semibold text-primary/90",
                            !isHeader && included && "text-foreground/80",
                            !isHeader && !included && "text-slate-400",
                          )}
                        >
                          {text}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* CTA */}
                <div className="mt-8">
                  {plan.comingSoon ? (
                    <Button
                      variant="outline"
                      disabled
                      className="w-full h-12 font-bold uppercase tracking-widest text-[10px] rounded-xl border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                      size="lg"
                    >
                      Coming soon
                    </Button>
                  ) : (
                    <Link href={`/auth?tier=${plan.tierKey}`} className="block">
                      <Button
                        variant={plan.ctaVariant}
                        className={cn(
                          "w-full min-h-[44px] h-12 font-bold uppercase tracking-widest text-[10px] rounded-xl transition-all duration-200",
                          (plan.popular || plan.badge) &&
                            "bg-orange-600 hover:bg-orange-700 hover:scale-[1.02] text-white shadow-lg shadow-orange-100",
                          !plan.popular && !plan.badge && "hover:scale-[1.02]",
                        )}
                        size="lg"
                      >
                        {plan.cta}
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
