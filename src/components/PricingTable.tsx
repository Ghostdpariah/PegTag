// src/components/PricingTable.tsx
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRICING_TIERS } from "@/lib/tiers";
import { cn } from "@/lib/utils";

export function PricingTable({
  onSelectTier,
}: {
  onSelectTier: (tier: string) => void;
}) {
  const features = [
    {
      name: "Tag Creation",
      free: "Unlimited",
      starter: "Unlimited",
      growth: "Unlimited",
      business: "Unlimited",
    },
    {
      name: "Anti-Griefing",
      free: "✓",
      starter: "✓",
      growth: "✓",
      business: "✓",
    },
    {
      name: "Volatility Report",
      free: "—",
      starter: "✓",
      growth: "✓",
      business: "✓",
    },
    {
      name: "Active Locks",
      free: "5",
      starter: "50",
      growth: "250",
      business: "Unlimited",
    },
    {
      name: "Overage",
      free: "Stops at limit",
      starter: "₦150/lock",
      growth: "₦100/lock",
      business: "Negotiated",
    },
    {
      name: "Duration",
      free: "10 min",
      starter: "20 min",
      growth: "45 min",
      business: "60 min",
    },
    {
      name: "Payment",
      free: "No Auto-Verification",
      starter: "Auto-Verify (Paystack)",
      growth: "Auto-Verify (Paystack)",
      business: "Auto-Verify (Paystack)",
    },
    {
      name: "Branding",
      free: "—",
      starter: "Logo",
      growth: "Custom Branding",
      business: "Custom Branding",
    },
    {
      name: "Analytics",
      free: "—",
      starter: "Dashboard only",
      growth: "Dashboard + Export",
      business: "Full Data Export",
    },
    {
      name: "API",
      free: "No API Access",
      starter: "No API Access",
      growth: "No API Access",
      business: "API & Webhooks",
    },
    {
      name: "Support",
      free: "—",
      starter: "Email Support",
      growth: "Priority Support",
      business: "Dedicated Manager",
    },
    {
      name: "B2B Invoices & Bulk",
      free: "—",
      starter: "—",
      growth: "✓",
      business: "—",
    },
  ];

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
      <table className="w-full text-left border-collapse min-w-[800px]">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className="p-6 font-black text-slate-900 w-1/5">Features</th>
            {Object.entries(PRICING_TIERS).map(([key, tier]) => (
              <th
                key={key}
                className={cn(
                  "p-6 w-1/5 border-l border-slate-200",
                  key === "starter" && "bg-orange-50/50",
                )}
              >
                <h3
                  className={cn(
                    "text-xl font-black",
                    key === "starter" ? "text-orange-600" : "text-slate-900",
                  )}
                >
                  {tier.name}
                </h3>
                <p className="text-2xl font-black mt-2 tabular-nums">
                  {tier.price === 0
                    ? "₦0"
                    : tier.price === -1
                      ? "Custom"
                      : `₦${tier.price.toLocaleString()}`}
                  {tier.price > 0 && (
                    <span className="text-xs text-slate-500 font-medium">
                      /{tier.priceLabel}
                    </span>
                  )}
                </p>
                {tier.tagline && (
                  <p className="text-[10px] text-slate-500 font-medium mt-1 leading-tight">
                    {tier.tagline}
                  </p>
                )}
                <Button
                  onClick={() => onSelectTier(key)}
                  variant={key === "starter" ? "default" : "outline"}
                  className={cn(
                    "w-full mt-4 font-bold rounded-xl transition-all duration-200",
                    key === "starter" &&
                      "bg-orange-600 hover:bg-orange-700 hover:scale-[1.02] text-white",
                    key !== "starter" && "hover:scale-[1.02] hover:border-orange-300",
                  )}
                >
                  {tier.ctaText}
                </Button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {features.map((feature, i) => (
            <tr
              key={i}
              className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors"
            >
              <td className="p-4 text-sm font-bold text-slate-700">
                {feature.name}
              </td>
              <td className="p-4 text-sm font-medium text-slate-600 border-l border-slate-100">
                {feature.free}
              </td>
              <td className="p-4 text-sm font-medium text-slate-600 border-l border-orange-100 bg-orange-50/10">
                {feature.starter}
              </td>
              <td className="p-4 text-sm font-bold text-slate-900 border-l border-slate-100">
                {feature.growth}
              </td>
              <td className="p-4 text-sm font-medium text-slate-600 border-l border-slate-100">
                {feature.business}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
