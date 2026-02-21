"use client";

import { InfoPopover } from "@/components/ui/info-popover";
import { cn } from "@/lib/utils";
import { TRUST_BONUS_APPROVE, TRUST_PENALTY_REJECT } from "@/lib/trust-score";
import { ShieldCheck, AlertTriangle, ShieldAlert, TrendingUp, AlertCircle } from "lucide-react";

interface StatsCardProps {
  trustScore: number;
  integrityStatus: "GOOD" | "WARNING" | "RESTRICTED";
  successRate?: number;
  disputeRate?: number;
}

const RADIUS = 28;
const STROKE = 5;
const SIZE = 72;
const CENTER = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function getZone(score: number): "low" | "mid" | "high" {
  if (score < 40) return "low";
  if (score < 70) return "mid";
  return "high";
}

const ZONE_STYLES = {
  low: {
    ring: "stroke-red-500",
    bg: "from-red-50 to-white",
    badge: "bg-red-100 text-red-800 border-red-200",
    icon: ShieldAlert,
  },
  mid: {
    ring: "stroke-amber-500",
    bg: "from-amber-50 to-white",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    icon: AlertTriangle,
  },
  high: {
    ring: "stroke-emerald-500",
    bg: "from-emerald-50/60 to-white",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    icon: ShieldCheck,
  },
} as const;

const STATUS_CONFIG = {
  RESTRICTED: { label: "Restricted", color: "text-red-700", icon: ShieldAlert },
  WARNING: { label: "Warning", color: "text-amber-700", icon: AlertTriangle },
  GOOD: { label: "Good standing", color: "text-emerald-700", icon: ShieldCheck },
} as const;

export function StatsCard({
  trustScore,
  integrityStatus,
  successRate = 100,
  disputeRate = 0,
}: StatsCardProps) {
  const zone = getZone(trustScore);
  const styles = ZONE_STYLES[zone];
  const status = STATUS_CONFIG[integrityStatus];
  const StatusIcon = status.icon;

  const offset = CIRCUMFERENCE - (trustScore / 100) * CIRCUMFERENCE;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br shadow-sm h-full",
        "transition-all duration-300 hover:shadow-md hover:border-slate-300/80",
        styles.bg,
      )}
    >
      <div className="p-4 h-full flex flex-col">
        {/* Header: label + info */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Trust Score
          </p>
          <InfoPopover
            ariaLabel="How Trust Score is calculated"
            title="Trust Score (0–100)"
            side="left"
          >
            Confirming payment: +{TRUST_BONUS_APPROVE}. Paystack: +{TRUST_BONUS_APPROVE}. Unsolved
            dispute: −{TRUST_PENALTY_REJECT}. Starts at 100.
          </InfoPopover>
        </div>

        {/* Main: circular gauge + score + status in one row */}
        <div className="flex items-center gap-4">
          <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
            <svg
              className="absolute inset-0 rotate-[-90deg]"
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              aria-hidden
            >
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                strokeWidth={STROKE}
                className="stroke-slate-200"
              />
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={offset}
                className={cn("transition-all duration-700 ease-out", styles.ring)}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xl font-black tabular-nums text-slate-900 tracking-tight">
                {trustScore}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div
              className={cn(
                "inline-flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-full border text-[11px] font-semibold",
                styles.badge,
              )}
            >
              <StatusIcon className="h-3 w-3 shrink-0" />
              {status.label}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              +pay / −dispute
            </p>
          </div>
        </div>

        {/* Supporting metrics: single compact row with bars */}
        <div className="mt-4 pt-4 border-t border-slate-200/80 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-100">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  Success
                </p>
                <InfoPopover
                  ariaLabel="Success rate definition"
                  title="Success Rate"
                  iconSize="sm"
                >
                  Paid ÷ (Paid + Disputed)
                </InfoPopover>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-slate-100 overflow-hidden max-w-[60px]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${successRate}%` }}
                  />
                </div>
                <span className="text-sm font-bold tabular-nums text-slate-900">
                  {successRate.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-red-100">
              <AlertCircle className="h-3.5 w-3.5 text-red-600" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  Dispute
                </p>
                <InfoPopover
                  ariaLabel="Dispute rate definition"
                  title="Dispute Rate"
                  iconSize="sm"
                >
                  Disputed ÷ (Paid + Disputed)
                </InfoPopover>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-slate-100 overflow-hidden max-w-[60px]">
                  <div
                    className="h-full rounded-full bg-red-400 transition-all duration-500"
                    style={{ width: `${disputeRate}%` }}
                  />
                </div>
                <span className="text-sm font-bold tabular-nums text-slate-900">
                  {disputeRate.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
