// src/components/PricingTable.tsx
import { Check, X } from "lucide-react";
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
      name: "Lock Capacity",
      free: "5 Lifetime Locks",
      starter: "50 Locks / Month",
      growth: "250 Locks / Month",
      business: "Custom Volume",
    },
    {
      name: "Overage Fee",
      free: "Stops Working",
      starter: "₦150 per extra",
      growth: "₦100 per extra",
      business: "Negotiated",
    },
    {
      name: "Lock Duration",
      free: "10 Minutes",
      starter: "20 Minutes",
      growth: "45 Minutes",
      business: "60 Minutes",
    },
    {
      name: "Payment Method",
      free: "Manual Transfer",
      starter: "Paystack Link",
      growth: "Paystack Link",
      business: "API & Webhook",
    },
    {
      name: "Branding",
      free: "PegTag Branding",
      starter: "Custom Store Logo",
      growth: "Full White Label", // ✅ Updated Text
      business: "Full White Label", // ✅ Updated Text
    },
    {
      name: "Analytics",
      free: "None",
      starter: "View Counts",
      growth: "Volatility Report",
      business: "Full Data Export",
    },
    {
      name: "Team Access",
      free: "Single User",
      starter: "Single User",
      growth: "Single User",
      business: "Multiple Seats",
    },
    {
      name: "Support",
      free: "Community",
      starter: "Email Support",
      growth: "Priority Support",
      business: "Dedicated Manager",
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
                    key === "growth" ? "text-orange-600" : "text-slate-900",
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
                      /mo
                    </span>
                  )}
                </p>
                <Button
                  onClick={() => onSelectTier(key)}
                  variant={key === "growth" ? "default" : "outline"}
                  className={cn(
                    "w-full mt-4 font-bold rounded-xl",
                    key === "growth" &&
                      "bg-orange-600 hover:bg-orange-700 text-white",
                  )}
                >
                  {key === "free"
                    ? "Current Plan"
                    : key === "business"
                      ? "Contact Sales"
                      : `Get ${tier.name}`}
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
