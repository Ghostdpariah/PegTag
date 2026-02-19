"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ShieldCheck, AlertTriangle, Globe, ServerCrash } from "lucide-react";

export type OracleStatus =
  | "LIVE"
  | "LIVE_SINGLE"
  | "LIVE_TRIANGULATED"
  | "LOADING"
  | "STALE"
  | "FALLBACK"
  | "DEGRADED";

interface OracleDisplayProps {
  rate: number;
  currency: string;
  status: OracleStatus;
  bufferBps: number;
  lastFetch: Date | null;
  /** Percentage change vs previous rate (e.g. +1.5 or -0.8). Shows sticker when set. */
  pctChange?: number | null;
}

export function OracleRateDisplay({
  rate,
  currency,
  status,
  bufferBps,
  lastFetch,
  pctChange = null,
}: OracleDisplayProps) {
  // ✅ NEW: Auto-updating "Time Ago" text
  const [timeAgo, setTimeAgo] = useState("Waiting...");

  useEffect(() => {
    if (!lastFetch) return;

    const updateTime = () => {
      const seconds = Math.floor(
        (new Date().getTime() - lastFetch.getTime()) / 1000,
      );

      if (seconds < 5) setTimeAgo("Just now");
      else if (seconds < 60) setTimeAgo(`${seconds}s ago`);
      else if (seconds < 3600) setTimeAgo(`${Math.floor(seconds / 60)}m ago`);
      else setTimeAgo("Old Data");
    };

    // Update the text every 5 seconds so "Just now" becomes "10s ago" automatically
    updateTime();
    const interval = setInterval(updateTime, 5000);
    return () => clearInterval(interval);
  }, [lastFetch]);

  const isLive =
    status === "LIVE" ||
    status === "LIVE_SINGLE" ||
    status === "LIVE_TRIANGULATED";

  const getStatusConfig = () => {
    switch (status) {
      case "LIVE":
      case "LIVE_SINGLE":
      case "LIVE_TRIANGULATED":
        return {
          color: "bg-emerald-50 text-emerald-700 border-emerald-100",
          icon: ShieldCheck,
          label: "Live Rate",
          sub: `Synced: ${timeAgo}`,
        };
      case "LOADING":
        return {
          color: "bg-slate-50 text-slate-500 border-slate-100",
          icon: Globe,
          label: "Analyzing Market...",
          sub: "Connecting to Feed...",
        };
      case "STALE":
      case "DEGRADED":
      case "FALLBACK":
        return {
          color: "bg-amber-50 text-amber-700 border-amber-100",
          icon: AlertTriangle,
          label: status === "FALLBACK" ? "Fallback Rate" : "Cached Data",
          sub: status === "FALLBACK" ? "Live feed unavailable" : "Live feed interrupted",
        };
      default:
        return {
          color: "bg-slate-50 text-slate-500 border-slate-100",
          icon: ServerCrash,
          label: "System Offline",
          sub: "Check connection",
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;
  const bufferPercent = (bufferBps / 100).toFixed(1);

  return (
    <div
      className={cn(
        "flex items-center justify-between p-3 rounded-xl border transition-all duration-500",
        config.color,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative p-2 bg-white rounded-lg shadow-sm">
          <Icon
            className={cn("h-5 w-5", status === "LOADING" && "animate-spin")}
          />
          {isLive && (
            <span
              className="absolute -top-0.5 -right-0.5 flex h-2 w-2"
              title="Live rate"
            >
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white" />
            </span>
          )}
        </div>
        <div>
          <h4 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest opacity-90">
            {config.label}
            {isLive && (
              <span className="inline-flex items-center gap-1 text-[9px] font-bold normal-case tracking-wide px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700">
                <span className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
                LIVE
              </span>
            )}
          </h4>
          <p className="text-[10px] font-bold opacity-70 tabular-nums">
            {config.sub}
          </p>
        </div>
      </div>

      <div className="text-right">
        <div className="relative inline-flex items-baseline">
          <div className="text-xl font-black tracking-tight leading-none inline-flex items-baseline gap-1 pr-12">
            <span className="text-[10px] align-top opacity-50 mr-0.5">₦</span>
            {rate.toLocaleString()}
            <span className="text-[10px] font-bold opacity-50">
              /{currency}
            </span>
          </div>
          {pctChange != null && (
            <span
              className={cn(
                "absolute -top-0.5 right-0 text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums",
                pctChange > 0
                  ? "bg-red-500/15 text-red-600 border border-red-300/50"
                  : pctChange < 0
                    ? "bg-emerald-500/15 text-emerald-600 border border-emerald-300/50"
                    : "bg-slate-200/50 text-slate-600 border border-slate-200",
              )}
              title={
                pctChange > 0
                  ? "Rate increased vs last refresh"
                  : pctChange < 0
                    ? "Rate decreased vs last refresh"
                    : "No change"
              }
            >
              {pctChange > 0 ? "+" : ""}
              {pctChange.toFixed(2)}%
            </span>
          )}
        </div>
        {status !== "LOADING" && (
          <p className="text-[9px] font-bold opacity-60 mt-0.5">
            +{bufferPercent}% Buffer
          </p>
        )}
      </div>
    </div>
  );
}
