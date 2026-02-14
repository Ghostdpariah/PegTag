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
}

export function OracleRateDisplay({
  rate,
  currency,
  status,
  bufferBps,
  lastFetch,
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

  const getStatusConfig = () => {
    switch (status) {
      case "LIVE":
      case "LIVE_SINGLE":
      case "LIVE_TRIANGULATED":
        return {
          color: "bg-emerald-50 text-emerald-700 border-emerald-100",
          icon: ShieldCheck,
          label: "Auto-Peg Active",
          // ✅ FIX: Using the relative time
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
        <div className="p-2 bg-white rounded-lg shadow-sm">
          <Icon
            className={cn("h-5 w-5", status === "LOADING" && "animate-spin")}
          />
        </div>
        <div>
          <h4 className="text-xs font-black uppercase tracking-widest opacity-90">
            {config.label}
          </h4>
          <p className="text-[10px] font-bold opacity-70 tabular-nums">
            {config.sub}
          </p>
        </div>
      </div>

      <div className="text-right">
        <div className="text-xl font-black tracking-tight leading-none">
          <span className="text-[10px] align-top opacity-50 mr-0.5">₦</span>
          {rate.toLocaleString()}
          <span className="text-[10px] font-bold opacity-50 ml-1">
            /{currency}
          </span>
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
