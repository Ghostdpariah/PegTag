"use client";

import { InfoPopover } from "@/components/ui/info-popover";
import { cn } from "@/lib/utils";
import { TRUST_BONUS_APPROVE, TRUST_PENALTY_REJECT } from "@/lib/trust-score";

interface StatsCardProps {
  trustScore: number;
  integrityStatus: "GOOD" | "WARNING" | "RESTRICTED";
  successRate?: number;
  disputeRate?: number;
}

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
    RESTRICTED: { label: "Restricted", color: "text-red-600" },
    WARNING: { label: "Warning", color: "text-amber-600" },
    GOOD: { label: "Good Standing", color: "text-emerald-600" },
  } as const;

  const status = statusConfig[integrityStatus];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm h-full transition-shadow hover:shadow-md">
      {/* Left accent — status color */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl"
        style={{ backgroundColor: zoneColor }}
      />

      <div className="pl-6 pr-5 py-6 h-full flex flex-col">
        {/* Primary: Score + Status — one clear focal point */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Trust Score
            </p>
            <p className="mt-1 text-4xl font-black tabular-nums text-slate-900 tracking-tight">
              {trustScore}
            </p>
            <p className={cn("mt-2 text-sm font-semibold", status.color)}>
              {status.label}
            </p>
          </div>
          <InfoPopover
            ariaLabel="How Trust Score is calculated"
            title="Trust Score (0–100)"
            side="left"
          >
            Confirming payment: +{TRUST_BONUS_APPROVE}. Paystack: +{TRUST_BONUS_APPROVE}. Unsolved dispute: −{TRUST_PENALTY_REJECT}. Starts at 100.
          </InfoPopover>
        </div>

        {/* Gauge — minimal, supports the number */}
        <div className="mt-6">
          <div className="relative h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${trustScore}%`, backgroundColor: zoneColor }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[10px] font-medium text-slate-400">
            <span>0</span>
            <span>100</span>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500 leading-relaxed">
          Confirming payment adds; unsolved dispute subtracts.
        </p>

        {/* Supporting metrics — compact, secondary */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Success
              </p>
              <InfoPopover ariaLabel="Success rate definition" title="Success Rate" iconSize="sm">
                Paid ÷ (Paid + Disputed)
              </InfoPopover>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1">
              <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${successRate}%` }} />
            </div>
            <p className="text-sm font-bold tabular-nums text-slate-800">{successRate.toFixed(1)}%</p>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Dispute
              </p>
              <InfoPopover ariaLabel="Dispute rate definition" title="Dispute Rate" iconSize="sm">
                Disputed ÷ (Paid + Disputed)
              </InfoPopover>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1">
              <div className="h-full rounded-full bg-red-400 transition-all duration-500" style={{ width: `${disputeRate}%` }} />
            </div>
            <p className="text-sm font-bold tabular-nums text-slate-800">{disputeRate.toFixed(1)}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}
