"use client";
// Dev: Phase 4 — Calculator with two layers (core + advanced) and contextual FX coverage help.
import Link from "next/link";
import { ChevronDown, ChevronUp, ShieldCheck, Info } from "lucide-react";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { computeFinalPrice, type MarginMode } from "@/lib/pricing-formula";
import { cn } from "@/lib/utils";

const BUFFER_PCT = 1.5; // SAFETY_BUFFER 1.015 = ~1.5%
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  GBP: "£",
  EUR: "€",
  CNY: "¥",
  NGN: "₦",
};
const CURRENCIES = ["USD", "GBP", "EUR", "CNY", "NGN"] as const;
type Currency = (typeof CURRENCIES)[number];
const MOCK_RATES: Record<Currency, number> = { USD: 1650, GBP: 2180, EUR: 1850, CNY: 235, NGN: 1 };

export default function DevProPhase4CalculatorPage() {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [pegCurrency, setPegCurrency] = useState<Currency>("USD");
  const [uiMode, setUiMode] = useState<"protected" | "manual">("protected");
  const [productName, setProductName] = useState("");
  const [costInput, setCostInput] = useState("1199");
  const [shippingInput, setShippingInput] = useState("0");
  const [margin, setMargin] = useState("15");
  const [marginMode, setMarginMode] = useState<MarginMode>("on_cost");
  const [validityMins, setValidityMins] = useState("30");
  const [includeVat, setIncludeVat] = useState(false);
  const [useBrandedTag, setUseBrandedTag] = useState(true);
  const [priceNegotiable, setPriceNegotiable] = useState(false);

  // Dev-only: hardcoded mock data. Do NOT fetch /api/oracle here — it consumes rate limits (60/min/IP)
  // and triggers external FX APIs. Production Calculator uses the real oracle.
  const [manualRate, setManualRate] = useState("");
  const mockRate = MOCK_RATES[pegCurrency] ?? 1650;
  const [pctChange] = useState<number | null>(0.12); // Simulated small move for UI demo (protected only)
  const oracle = {
    rate: mockRate,
    status: "LIVE" as const,
    lastFetch: new Date(),
  };

  const totalCost = (parseFloat(costInput) || 0) + (parseFloat(shippingInput) || 0);
  const effectiveRate =
    uiMode === "protected"
      ? oracle.rate
      : pegCurrency === "NGN"
        ? 1
        : parseFloat(manualRate) || oracle.rate;
  const marginNum = parseFloat(margin);
  const safePrice =
    totalCost > 0 &&
    !Number.isNaN(marginNum) &&
    (marginMode !== "on_price" || marginNum < 100)
      ? computeFinalPrice(totalCost, marginNum, effectiveRate, uiMode === "protected", includeVat, marginMode)
      : 0;

  const isLive = ["LIVE", "LIVE_SINGLE", "LIVE_TRIANGULATED"].includes(oracle.status);
  const rateDisplay = oracle.rate > 0 ? Math.round(oracle.rate).toLocaleString() : "—";
  const timeAgo =
    !oracle.lastFetch ? "—" :
    (() => {
      const s = Math.floor((Date.now() - oracle.lastFetch!.getTime()) / 1000);
      if (s < 5) return "Just now";
      if (s < 60) return `${s}s ago`;
      return `${Math.floor(s / 60)}m ago`;
    })();

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 4 · Calculator staging (dev)</span>
        <Link href="/dev/pro-phase4" className="text-xs text-amber-700 hover:underline">← Phase 4</Link>
      </div>

      <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Calculator two-layer layout</h1>
          <p className="text-sm text-slate-500 mt-1">
            Core inputs always visible; Advanced (VAT, branding, negotiable) in a collapsible section.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
          {/* CORE — always visible */}
          <div className="space-y-4">
            <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest">Core</h2>
            <div className="grid gap-3">
              <div>
                <label className="text-[9px] font-bold uppercase text-slate-400">Product name</label>
                <input
                  type="text"
                  placeholder="e.g. iPhone 15 Pro"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {/* FX Rate — live (protected) or manual input (unprotected). NGN needs no rate. */}
              {pegCurrency !== "NGN" && uiMode === "protected" && (
                <div
                  className={`relative overflow-hidden rounded-xl p-3 -m-2 border transition-all ${
                    isLive ? "border-emerald-200/60 bg-emerald-50/40" : "border-slate-200 bg-slate-50/30"
                  }`}
                >
                  {isLive && pctChange != null && (
                    <span
                      className={`absolute top-2 right-2 text-[9px] font-semibold tabular-nums ${
                        pctChange > 0 ? "text-emerald-600" : pctChange < 0 ? "text-red-600" : "text-slate-500"
                      }`}
                    >
                      {pctChange > 0 ? "+" : ""}
                      {pctChange.toFixed(2)}%
                    </span>
                  )}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black uppercase text-slate-400">FX Rate</span>
                      {isLive && (
                        <span className="inline-flex items-center gap-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 border border-emerald-300/50">
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 animate-ping opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                          </span>
                          LIVE
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] font-semibold text-slate-500 tabular-nums">{timeAgo}</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-[10px] text-slate-500">₦</span>
                    <span className="text-xl font-black tabular-nums text-slate-800">{rateDisplay}</span>
                    <span className="text-[10px] font-bold text-slate-500">/{pegCurrency}</span>
                    <span className="text-[9px] text-slate-400 ml-1">+{BUFFER_PCT}% buffer</span>
                  </div>
                </div>
              )}
              {pegCurrency !== "NGN" && uiMode === "manual" && (
                <div className="rounded-xl border border-amber-200/60 bg-amber-50/30 p-3 -m-2">
                  <label className="text-[9px] font-black uppercase text-slate-400">Your rate (₦/{pegCurrency})</label>
                  <p className="text-[10px] text-amber-800 mt-0.5 mb-2">
                    Unprotected does not keep you covered when the exchange rate moves against you. Your profit margin and replacement cost are at risk (restocking may cost more).
                  </p>
                  <input
                    type="number"
                    placeholder={String(Math.round(MOCK_RATES[pegCurrency]))}
                    value={manualRate}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "" || /^\d*\.?\d*$/.test(v)) setManualRate(v);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono bg-white"
                    min={1}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold uppercase text-slate-400">Currency</label>
                  <select
                    value={pegCurrency}
                    onChange={(e) => setPegCurrency(e.target.value as Currency)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c} {CURRENCY_SYMBOLS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase text-slate-400">FX mode</label>
                  <div className="mt-1 flex gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setUiMode("protected")}
                      className={`flex-1 rounded py-2 text-xs font-bold transition-colors ${
                        uiMode === "protected" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"
                      }`}
                    >
                      FX Protected
                    </button>
                    <button
                      type="button"
                      onClick={() => setUiMode("manual")}
                      className={`flex-1 rounded py-2 text-xs font-bold transition-colors ${
                        uiMode === "manual" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"
                      }`}
                    >
                      Unprotected
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold uppercase text-slate-400">
                    Item cost ({CURRENCY_SYMBOLS[pegCurrency]})
                  </label>
                  <input
                    type="number"
                    placeholder="1199"
                    value={costInput}
                    onChange={(e) => setCostInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase text-slate-400">
                    Shipping / delivery ({CURRENCY_SYMBOLS[pegCurrency]})
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={shippingInput}
                    onChange={(e) => setShippingInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-bold uppercase text-slate-400">Profit model</label>
                <div className="flex gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2">
                  <button
                    type="button"
                    onClick={() => setMarginMode("on_cost")}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold text-left transition-colors",
                      marginMode === "on_cost"
                        ? "bg-white shadow-sm text-slate-900 border border-slate-200"
                        : "text-slate-600 hover:bg-slate-100",
                    )}
                  >
                    <span className="block font-bold">On cost</span>
                    <span className="text-[9px] text-slate-500 font-normal">Add X% of cost as profit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarginMode("on_price")}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold text-left transition-colors",
                      marginMode === "on_price"
                        ? "bg-white shadow-sm text-slate-900 border border-slate-200"
                        : "text-slate-600 hover:bg-slate-100",
                    )}
                  >
                    <span className="block font-bold">On price</span>
                    <span className="text-[9px] text-slate-500 font-normal">X% of final price is profit</span>
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase text-slate-400">
                  Margin (%)
                  {marginMode === "on_price" && (
                    <span className="ml-1 font-normal text-slate-500">— 0–99% of selling price</span>
                  )}
                </label>
                <input
                  type="number"
                  placeholder={marginMode === "on_cost" ? "15" : "13"}
                  min={marginMode === "on_price" ? 0 : undefined}
                  max={marginMode === "on_price" ? 99.99 : undefined}
                  value={margin}
                  onChange={(e) => setMargin(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase text-slate-400">Your safe price</label>
                <p className="mt-1 text-2xl font-black text-slate-800 tabular-nums">
                  ₦{safePrice > 0 ? safePrice.toLocaleString() : "—"}
                </p>
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase text-slate-400">Validity (minutes)</label>
                <select
                  value={validityMins}
                  onChange={(e) => setValidityMins(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="15">15</option>
                  <option value="30">30</option>
                  <option value="60">60</option>
                </select>
              </div>
            </div>
          </div>

          {/* Contextual help — under FX Protected */}
          {uiMode === "protected" && pegCurrency !== "NGN" && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-emerald-800 font-medium leading-relaxed">
                FX Protected keeps you covered when the exchange rate moves against you. It protects your profit margin and replacement cost (so you can restock).
              </p>
            </div>
          )}

          {/* ADVANCED — collapsible with hint */}
          <div className="border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setAdvancedOpen(!advancedOpen)}
              className="flex w-full items-center justify-between gap-2 text-left rounded-lg hover:bg-slate-50/80 py-1 -mx-1 px-1"
            >
              <div>
                <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest">Advanced</h2>
                <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                  VAT · Branding · Negotiable
                </p>
              </div>
              {advancedOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>
            {advancedOpen && (
              <div className="mt-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
                <div className="space-y-2 rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-800">Include VAT (7.5%)</span>
                    <Switch checked={includeVat} onCheckedChange={setIncludeVat} />
                  </div>
                  {includeVat && (
                    <div className="flex gap-2 text-[10px] text-amber-800">
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                      <p className="font-medium leading-relaxed">
                        VAT (7.5%) applies only if you are registered with FIRS. Under the Finance Act 2020 and
                        Nigeria Tax Act 2025, registration is required when your annual taxable turnover reaches
                        ₦25 million or more. If you are below that threshold or not registered, you must not charge
                        VAT. Verify your status with FIRS before using this option.
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-800">Use branded tag</span>
                  <Switch checked={useBrandedTag} onCheckedChange={setUseBrandedTag} />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-800">Buyer can negotiate price</span>
                  <Switch checked={priceNegotiable} onCheckedChange={setPriceNegotiable} />
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          In production: Calculator refactor to split sections. Contextual help derives from{" "}
          <code className="bg-slate-100 px-1 rounded">SAFETY_BUFFER</code> (1.015 = ~1.5%). Shipping is part of cost.
        </p>
      </div>
    </div>
  );
}
