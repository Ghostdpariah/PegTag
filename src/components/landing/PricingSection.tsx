"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Check, Zap, Crown, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link"; // ✅ Optimized for Next.js navigation

const plans = [
  {
    tierKey: "free" as const,
    name: "Free Trial",
    price: "₦0",
    period: "",
    description: "For testing the waters.",
    cta: "Start Free",
    ctaVariant: "outline" as const,
    popular: false,
    features: [
      "Unlimited Tag Creation",
      "Anti-Griefing Logic",
      "Rate Change Alerts",
      "5 Active Locks",
      "10 Minute Duration",
      "No Auto-Verification",
      "No Custom Branding",
      "No Analytics",
      "No API Access",
      "Community",
    ],
    icon: Zap,
  },
  {
    tierKey: "starter" as const,
    name: "Starter",
    price: "₦5,000",
    period: "/mo",
    description: "For instagram vendors.",
    cta: "Get Starter",
    ctaVariant: "default" as const,
    popular: true,
    features: [
      "Everything in Free Trial, plus:",
      "50 Active Locks",
      "20 Minute Duration",
      "Auto-Verify (Paystack)",
      "Custom Branding",
      "View Count Analytics",
      "No API Access",
      "Email Support",
    ],
    icon: Zap,
  },
  {
    tierKey: "growth" as const,
    name: "Growth",
    price: "₦20,000",
    period: "/mo",
    description: "For volume importers.",
    cta: "Get Growth",
    ctaVariant: "default" as const,
    popular: false,
    features: [
      "Everything in Starter, plus:",
      "250 Active Locks",
      "45 Minute Duration",
      "Volatility Reports",
      "No API Access",
      "Priority Support",
    ],
    icon: Crown,
  },
  {
    tierKey: "business" as const,
    name: "Business",
    price: "Custom",
    period: "",
    description: "For enterprise teams.",
    cta: "Contact Sales",
    ctaVariant: "outline" as const,
    popular: false,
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

export function PricingSection() {
  return (
    <section id="pricing" className="py-24 md:py-32 bg-secondary/50">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            Pricing
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            Scale With Confidence
          </h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
            Start free, upgrade when you need more locks and automation.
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
                plan.popular
                  ? "border-primary shadow-lg shadow-primary/10 scale-[1.02]"
                  : "border-border hover:border-primary/20",
              )}
            >
              {plan.popular && (
                <div className="bg-primary text-primary-foreground text-center py-1.5 text-[10px] font-black uppercase tracking-widest">
                  Best Value
                </div>
              )}

              <div className="p-8 flex-1 flex flex-col">
                {/* Header */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
                      <plan.icon className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                      {plan.name}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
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
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-2.5">
                      {feature.startsWith("Everything in") ? (
                        <span className="text-xs font-bold text-primary shrink-0">
                          +
                        </span>
                      ) : (
                        <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      )}
                      <span
                        className={cn(
                          "text-sm text-foreground/80",
                          feature.startsWith("Everything in") &&
                            "font-semibold text-primary/90",
                        )}
                      >
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <div className="mt-8">
                  {/* ✅ Link wrapper for pre-fetching and instant auth routing */}
                  <Link href={`/auth?tier=${plan.tierKey}`} className="block">
                    <Button
                      variant={plan.ctaVariant}
                      className={cn(
                        "w-full h-12 font-bold uppercase tracking-widest text-[10px] rounded-xl transition-all duration-200",
                        plan.popular &&
                          "bg-orange-600 hover:bg-orange-700 hover:scale-[1.02] text-white shadow-lg shadow-orange-100",
                        !plan.popular && "hover:scale-[1.02]",
                      )}
                      size="lg"
                    >
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
