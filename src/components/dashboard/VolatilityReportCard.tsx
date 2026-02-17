"use client";

import { TrendingDown, AlertTriangle } from "lucide-react";
import Link from "next/link";

interface VolatilityReportCardProps {
  staleRateCount: number;
}

export function VolatilityReportCard({ staleRateCount }: VolatilityReportCardProps) {
  return (
    <div className="relative rounded-2xl overflow-hidden bg-white/90 backdrop-blur border border-slate-200/80 shadow-sm hover:shadow-lg hover:border-slate-300/80 transition-all duration-300 h-full">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 to-amber-600 rounded-l-2xl" />
      <div className="p-6 pl-7 h-full flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <TrendingDown className="w-4 h-4 text-amber-500" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
            Volatility Report
          </h3>
        </div>
        {staleRateCount > 0 ? (
          <div className="flex-1 flex flex-col gap-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200/80">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  {staleRateCount} tag{staleRateCount === 1 ? "" : "s"} with rate
                  {staleRateCount === 1 ? "" : "s"} more than 3% from current market.
                </p>
                <p className="text-xs text-amber-700 mt-1">
                  Create new tags so buyers see accurate pricing.
                </p>
                <Link
                  href="/create"
                  className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-amber-700 hover:text-amber-800"
                >
                  Create new tag →
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center">
            <p className="text-sm text-slate-500 font-medium">
              All tags have current rates. No action needed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
