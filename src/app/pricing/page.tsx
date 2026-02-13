"use client";

import { motion } from "framer-motion";
import {
  Check,
  X,
  Zap,
  Crown,
  Building2,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { cn } from "@/lib/utils";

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
    <div className="min-h-screen bg-background pt-24 pb-20">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-slate-900 mb-4">
            Simple, Transparent{" "}
            <span className="text-orange-600">Protection</span>.
          </h1>
          <p className="text-lg text-slate-500">
            Start for free. Upgrade when your volume demands automation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {tiers.map((tier, i) => {
            const Icon = getIcon(tier.key);
            const isGrowth = tier.key === "growth";
            const previousTier = i > 0 ? tiers[i - 1] : null;

            const FeatureItem = ({
              included,
              text,
              highlight = false,
            }: {
              included: boolean;
              text: string;
              highlight?: boolean;
            }) => (
              <li className="flex items-start gap-3 text-xs font-medium">
                {included ? (
                  <Check
                    className={cn(
                      "w-4 h-4 shrink-0",
                      isGrowth ? "text-orange-400" : "text-orange-600",
                    )}
                  />
                ) : (
                  <X
                    className={cn(
                      "w-4 h-4 shrink-0",
                      isGrowth ? "text-white/30" : "text-slate-300",
                    )}
                  />
                )}
                <span
                  className={cn(
                    included
                      ? isGrowth
                        ? "text-white/90"
                        : "text-slate-700"
                      : isGrowth
                        ? "text-white/30"
                        : "text-slate-400",
                    highlight && included && "font-bold",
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
                transition={{ delay: i * 0.1 }}
                className={cn(
                  "flex flex-col p-6 rounded-[2rem] border transition-all duration-300 relative",
                  isGrowth
                    ? "bg-slate-900 text-white border-slate-900 shadow-2xl scale-105 z-10"
                    : "bg-white border-slate-200 text-slate-900 hover:border-orange-200 hover:shadow-xl",
                )}
              >
                {isGrowth && (
                  <div className="absolute top-0 inset-x-0 -mt-3 flex justify-center">
                    <span className="bg-orange-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-md">
                      Best Value
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center mb-4",
                      isGrowth ? "bg-white/10" : "bg-orange-50",
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-5 h-5",
                        isGrowth ? "text-orange-400" : "text-orange-600",
                      )}
                    />
                  </div>
                  <h3
                    className={cn(
                      "text-lg font-black uppercase tracking-wide",
                      isGrowth ? "text-white" : "text-slate-900",
                    )}
                  >
                    {tier.name}
                  </h3>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span
                      className={cn(
                        "text-3xl font-black",
                        isGrowth ? "text-white" : "text-slate-900",
                      )}
                    >
                      {tier.price === 0
                        ? "₦0"
                        : tier.price === -1
                          ? "Custom"
                          : `₦${tier.price.toLocaleString()}`}
                    </span>
                    {tier.price > 0 && (
                      <span
                        className={cn(
                          "text-xs font-medium",
                          isGrowth ? "text-white/50" : "text-slate-400",
                        )}
                      >
                        /mo
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      "text-xs mt-2 font-medium",
                      isGrowth ? "text-white/60" : "text-slate-500",
                    )}
                  >
                    {tier.key === "free" && "For testing the waters."}
                    {tier.key === "starter" && "For instagram vendors."}
                    {tier.key === "growth" && "For volume importers."}
                    {tier.key === "business" && "For enterprise teams."}
                  </p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {previousTier && (
                    <li
                      className={cn(
                        "flex items-center gap-2 text-xs font-bold pb-2 mb-2 border-b",
                        isGrowth
                          ? "text-orange-400 border-white/10"
                          : "text-orange-600 border-orange-50",
                      )}
                    >
                      <Plus className="w-3 h-3" />
                      <span>Everything in {previousTier.name}, plus:</span>
                    </li>
                  )}

                  <FeatureItem included={true} text="Unlimited Tag Creation" />
                  <FeatureItem included={true} text="Anti-Griefing Logic" />
                  <FeatureItem
                    included={true}
                    highlight={true}
                    text={`${tier.locks >= 999999 ? "Unlimited" : tier.locks} Active Locks`}
                  />
                  <FeatureItem
                    included={true}
                    highlight={true}
                    text={`${tier.durationMax} Minute Duration`}
                  />
                  <FeatureItem
                    included={tier.paymentMethod !== "manual"}
                    text={
                      tier.paymentMethod !== "manual"
                        ? "Auto-Verify (Paystack)"
                        : "No Auto-Verification"
                    }
                  />
                  <FeatureItem
                    included={tier.branding !== "pegtag"}
                    text={
                      tier.branding !== "pegtag"
                        ? "Custom Branding"
                        : "No Custom Branding"
                    }
                  />

                  {/* ✅ FIXED ANALYTICS LOGIC: Show Check for all tiers except 'free' */}
                  <FeatureItem
                    included={tier.key !== "free"}
                    text={
                      tier.key === "free"
                        ? "No Analytics"
                        : tier.key === "starter"
                          ? "View Count Analytics"
                          : tier.key === "growth"
                            ? "Volatility Reports"
                            : "Full Data Export"
                    }
                  />

                  <FeatureItem
                    included={tier.key === "business"}
                    text={
                      tier.key === "business"
                        ? "API & Webhooks"
                        : "No API Access"
                    }
                  />
                  <FeatureItem included={true} text={tier.support} />
                </ul>

                <Link href={`/auth?tier=${tier.key}`}>
                  <Button
                    variant={isGrowth ? "default" : "outline"}
                    className={cn(
                      "w-full h-12 rounded-xl font-bold transition-all",
                      isGrowth
                        ? "bg-orange-600 hover:bg-orange-700 text-white border-0"
                        : "border-slate-200 hover:border-slate-900 hover:bg-slate-50",
                    )}
                  >
                    {tier.price === 0
                      ? "Start Free"
                      : tier.price === -1
                        ? "Contact Sales"
                        : `Get ${tier.name}`}
                  </Button>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
