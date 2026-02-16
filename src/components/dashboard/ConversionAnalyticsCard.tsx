"use client";

import { Receipt, CreditCard, TrendingUp, Shield, CheckCircle2, XCircle } from "lucide-react";

type SubscriptionTier = "free" | "starter" | "growth" | "business";

interface ConversionAnalyticsCardProps {
  manualPaidCount: number;
  paystackPaidCount: number;
  revenueProtected: number;
  formatNaira: (n: number) => string;
  tier?: SubscriptionTier;
  onUpgradeClick?: () => void;
  /** Conversion funnel: created vs converted vs non-converted */
  totalCreated?: number;
  convertingCount?: number;
  nonConvertingCount?: number;
  conversionRate?: number;
}

export function ConversionAnalyticsCard({
  manualPaidCount,
  paystackPaidCount,
  revenueProtected,
  formatNaira,
  tier,
  onUpgradeClick,
  totalCreated = 0,
  convertingCount = 0,
  nonConvertingCount = 0,
  conversionRate = 0,
}: ConversionAnalyticsCardProps) {
  const total = manualPaidCount + paystackPaidCount;
  const manualPct = total > 0 ? (manualPaidCount / total) * 100 : 50;
  const paystackPct = total > 0 ? (paystackPaidCount / total) * 100 : 50;

  return (
    <div className="relative rounded-2xl overflow-hidden bg-white/90 backdrop-blur border border-slate-200/80 shadow-sm hover:shadow-lg hover:border-slate-300/80 transition-all duration-300 group h-full">
      {/* Left accent */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 via-slate-300 to-emerald-500 rounded-l-2xl" />

      <div className="p-6 pl-7 h-full flex flex-col">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-orange-500" />
            Conversion Analytics
          </h3>
        </div>

        {/* Progressive/regressive bar: Non-converted | Converted (full funnel) */}
        {totalCreated > 0 && (
          <div className="space-y-3 mb-4">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
              Conversion funnel
            </p>
            <div className="h-4 rounded-full overflow-hidden bg-slate-100 flex">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-700 ease-out min-w-0"
                style={{ width: `${(nonConvertingCount / totalCreated) * 100}%` }}
                title={`${nonConvertingCount} non-converted`}
              />
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-700 ease-out min-w-0"
                style={{ width: `${(convertingCount / totalCreated) * 100}%` }}
                title={`${convertingCount} converted`}
              />
            </div>
            <div className="flex justify-between gap-4">
              <div className="flex items-center gap-2">
                <XCircle className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-sm font-mono font-bold text-amber-600 tabular-nums">{nonConvertingCount}</span>
                <span className="text-[10px] text-slate-400 font-medium">Non-converted</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-sm font-mono font-bold text-emerald-600 tabular-nums">{convertingCount}</span>
                <span className="text-[10px] text-slate-400 font-medium">Converted</span>
              </div>
              <span className="text-[10px] font-bold text-slate-600 tabular-nums">{conversionRate.toFixed(1)}%</span>
            </div>
          </div>
        )}

        {/* Stacked bar: Manual | Paystack (of converted tags) */}
        <div className="space-y-3">
          {total > 0 && (
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
              Payment method (converted)
            </p>
          )}
          <div className="h-3 rounded-full overflow-hidden bg-slate-100 flex">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-700 ease-out min-w-0"
              style={{ width: total > 0 ? `${manualPct}%` : "50%" }}
            />
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-700 ease-out min-w-0"
              style={{ width: total > 0 ? `${paystackPct}%` : "50%" }}
            />
          </div>
          <div className="flex justify-between gap-4">
            <div className="flex items-center gap-2">
              <Receipt className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-sm font-mono font-bold text-slate-700 tabular-nums">{manualPaidCount}</span>
              <span className="text-[10px] text-slate-400 font-medium">Manual</span>
            </div>
            <div className="flex items-center gap-2">
              <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-sm font-mono font-bold text-emerald-600 tabular-nums">{paystackPaidCount}</span>
              <span className="text-[10px] text-slate-400 font-medium">Paystack</span>
            </div>
          </div>
        </div>

        {/* Volatility badge for Growth/Business (per pricing: Volatility Reports) */}
        {(tier === "growth" || tier === "business") && (
          <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <Shield className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
              FX volatility protection: Active on all locks
            </span>
          </div>
        )}

        {/* Revenue protected inline */}
        <div className="mt-5 pt-4 border-t border-dashed border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
              Revenue Protected
            </p>
            <p className="text-lg font-black text-slate-900 tabular-nums mt-0.5">
              {formatNaira(revenueProtected)}
            </p>
          </div>
          {onUpgradeClick && (
            <button
              onClick={onUpgradeClick}
              className="text-[10px] font-bold text-orange-600 hover:text-orange-700 hover:underline uppercase tracking-wider transition-colors"
            >
              Upgrade →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
