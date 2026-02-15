// Dev-only: Calculator without auth. Blocked in production by middleware.
"use client";

import { Calculator } from "@/components/Calculator";
import { type SubscriptionTier } from "@/lib/tiers";

export default function DevCalculatorPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            🔧 Dev Mode — No auth required. Tag creation will fail (no session).
          </p>
        </div>
        <div className="mb-6">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">
            Create Price Tag
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            Create a secure ledger entry for your product.
          </p>
        </div>

        <Calculator
          merchantTier={"starter" as SubscriptionTier}
          onUpgradeTrigger={() => alert("Upgrade clicked (dev)")}
          customLogo={null}
          customColor="#ea580c"
          businessName="Dev Merchant"
        />
      </div>
    </div>
  );
}
