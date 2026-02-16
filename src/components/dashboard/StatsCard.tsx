"use client";

import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { TRUST_BONUS_APPROVE, TRUST_PENALTY_REJECT } from "@/lib/trust-score";

interface StatsCardProps {
  trustScore: number;
  integrityStatus: "GOOD" | "WARNING" | "RESTRICTED";
  successRate?: number;
  disputeRate?: number;
}

const RADIUS = 42;
const STROKE = 5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Zone colors: 0–40 Restricted, 40–70 Warning, 70–100 Good
const ZONE_COLORS = ["#ef4444", "#f59e0b", "#059669"];

function getZoneIndex(score: number): number {
  if (score < 40) return 0;
  if (score < 70) return 1;
  return 2;
}

export function StatsCard({
  trustScore,
  integrityStatus,
  successRate = 100,
  disputeRate = 0,
}: StatsCardProps) {
  const zoneColor = ZONE_COLORS[getZoneIndex(trustScore)];

  const statusConfig = {
    RESTRICTED: { label: "Restricted", dotColor: "bg-red-500" },
    WARNING: { label: "Warning", dotColor: "bg-amber-500" },
    GOOD: { label: "Good Standing", dotColor: "bg-emerald-500" },
  } as const;

  const status = statusConfig[integrityStatus];
  const dashOffset = CIRCUMFERENCE - (trustScore / 100) * CIRCUMFERENCE;

  const seg1 = 0.4 * CIRCUMFERENCE;
  const seg2 = 0.3 * CIRCUMFERENCE;
  const seg3 = 0.3 * CIRCUMFERENCE;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-white h-full",
        "border-slate-200/80 shadow-sm shadow-slate-200/50",
        "transition-shadow duration-300 hover:shadow-md hover:shadow-slate-200/60",
      )}
    >
      <div
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: zoneColor }}
      />

      <div className="pl-5 pr-6 py-6 h-full flex flex-col gap-5">
        {/* Top: Gauge + Score + Status */}
        <div className="flex items-center gap-6">
          <div className="flex-shrink-0 relative w-28 h-28">
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 96 96"
            >
              <circle
                cx="48"
                cy="48"
                r={RADIUS}
                fill="none"
                stroke="#fecaca"
                strokeWidth={STROKE}
                strokeDasharray={`${seg1} ${CIRCUMFERENCE - seg1}`}
                strokeDashoffset={0}
                className="opacity-90"
              />
              <circle
                cx="48"
                cy="48"
                r={RADIUS}
                fill="none"
                stroke="#fde68a"
                strokeWidth={STROKE}
                strokeDasharray={`${seg2} ${CIRCUMFERENCE - seg2}`}
                strokeDashoffset={-seg1}
                className="opacity-90"
              />
              <circle
                cx="48"
                cy="48"
                r={RADIUS}
                fill="none"
                stroke="#a7f3d0"
                strokeWidth={STROKE}
                strokeDasharray={`${seg3} ${CIRCUMFERENCE - seg3}`}
                strokeDashoffset={-(seg1 + seg2)}
                className="opacity-90"
              />
              <circle
                cx="48"
                cy="48"
                r={RADIUS}
                fill="none"
                stroke={zoneColor}
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold tabular-nums text-slate-900 tracking-tight">
                {trustScore}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Trust Score
              </p>
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded-full p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1"
                      aria-label="How Trust Score is calculated"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-[280px] text-xs">
                    <p className="font-semibold mb-1">Trust Score (0–100)</p>
                    <p className="text-slate-600">
                      Confirming manual payment: +{TRUST_BONUS_APPROVE}. Paystack payments: +{TRUST_BONUS_APPROVE}. Unsolved dispute: −{TRUST_PENALTY_REJECT}. Starts at 100.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <p className="text-sm text-slate-600 mt-1 leading-snug">
              Confirming payment adds; unsolved dispute subtracts.
            </p>
            <div
              className={cn(
                "mt-4 inline-flex items-center gap-2 pl-3 py-2 pr-4 rounded-lg border-l-[3px]",
                integrityStatus === "RESTRICTED" &&
                  "border-l-red-500 bg-red-50/50",
                integrityStatus === "WARNING" &&
                  "border-l-amber-500 bg-amber-50/50",
                integrityStatus === "GOOD" &&
                  "border-l-emerald-500 bg-emerald-50/50",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full flex-shrink-0",
                  status.dotColor,
                )}
                aria-hidden
              />
              <span className="text-xs font-semibold text-slate-800">
                {status.label}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom: Success & Dispute rate analytics */}
        <TooltipProvider delayDuration={200}>
          <div className="flex gap-4 pt-4 border-t border-slate-100">
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Success Rate
                </p>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded-full p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1"
                      aria-label="How success rate is calculated"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[240px] text-xs">
                    <p className="font-semibold mb-1">Success Rate</p>
                    <p className="text-slate-600">
                      Successful payments (Paid) ÷ total resolved transactions
                      (Paid + Disputed).
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${successRate}%` }}
              />
            </div>
            <p className="text-sm font-bold tabular-nums text-slate-700">
              {successRate.toFixed(1)}%
            </p>
          </div>
          <div className="flex-1 flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Dispute Rate
              </p>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="rounded-full p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1"
                    aria-label="How dispute rate is calculated"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[240px] text-xs">
                  <p className="font-semibold mb-1">Dispute Rate</p>
                  <p className="text-slate-600">
                    Disputed outcomes ÷ total resolved transactions
                    (Paid + Disputed).
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-red-400 transition-all duration-500"
                style={{ width: `${disputeRate}%` }}
              />
            </div>
            <p className="text-sm font-bold tabular-nums text-slate-700">
              {disputeRate.toFixed(1)}%
            </p>
          </div>
        </div>
        </TooltipProvider>
      </div>
    </div>
  );
}
