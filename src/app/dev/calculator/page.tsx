// Dev-only: Calculator without auth. Blocked in production by proxy.
"use client";

import { useState } from "react";
import { Calculator } from "@/components/Calculator";
import { type SubscriptionTier } from "@/lib/tiers";

export default function DevCalculatorPage() {
  const [productionView, setProductionView] = useState(true);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            🔧 Dev Mode — No auth required. Tag creation will fail (no session).
          </p>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-white p-3">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={productionView}
              onChange={(e) => setProductionView(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span className="text-sm font-medium text-slate-700">
              Production view (what users see)
            </span>
          </label>
          <p className="text-xs text-slate-500">
            {productionView
              ? "Dev controls hidden. Rate-change badge only appears when the live rate actually changes."
              : "Dev controls visible below the FX rate so you can preview the badge."}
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
          showDevPctChangeControls={!productionView}
        />
      </div>
    </div>
  );
}
