"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, AlertTriangle, Trash2, Loader2, Eye, TrendingDown, Copy } from "lucide-react";
import { formatNaira, getValidityStatus, getVolatilityInfo, VOLATILITY_THRESHOLD_PCT, type PegTagData } from "@/lib/pegtag";
import { cn } from "@/lib/utils";

interface TagListItemProps {
  tag: PegTagData;
  isDeleting: boolean;
  onSelect: (id: string) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
  businessName?: string | null;
  brandColor?: string | null;
  currentRatesByCurrency?: Record<string, number>;
}

export function TagListItem({
  tag,
  isDeleting,
  onSelect,
  onDelete,
  businessName,
  brandColor,
  currentRatesByCurrency = {},
}: TagListItemProps) {
  const [isCopying, setIsCopying] = useState(false);
  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verify/${tag.id}`
      : "";

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCopying) return;
    setIsCopying(true);
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Failed to copy");
    } finally {
      setIsCopying(false);
    }
  };

  const status = getValidityStatus(tag.validUntil);
  const currentRate = currentRatesByCurrency[tag.pegCurrency] ?? 0;
  const volatility = getVolatilityInfo(tag.fxRateSnapshot, currentRate, tag.pegCurrency);
  const isStaleRate = status.isValid && volatility != null && volatility.pct >= VOLATILITY_THRESHOLD_PCT;
  const accentColor = status.isValid
    ? brandColor || "#10b981"
    : "#94a3b8";

  return (
    <div
      onClick={() => onSelect(tag.id)}
      className={cn(
        "group cursor-pointer bg-white border rounded-xl overflow-hidden transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 active:scale-[0.995]",
        "hover:shadow-md hover:border-slate-300",
        "relative border-slate-200/80",
      )}
    >
      {/* Accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
        style={{ backgroundColor: accentColor }}
      />
      {/* Receipt-style perforation hint */}
      <div className="absolute left-0 top-0 bottom-0 w-6 flex flex-col justify-around opacity-20 pointer-events-none">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="w-1 h-1 rounded-full bg-slate-400 ml-2" />
        ))}
      </div>

      <div className="flex-1 min-w-0 pl-6 sm:pl-5 py-5">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          {tag.protectionMode === "protected" ? (
            <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
          )}
          {isStaleRate && volatility && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200"
              title={
                volatility.direction === "up"
                  ? `Market is ${volatility.pct.toFixed(1)}% above your tag rate. Consider creating a new tag.`
                  : `Market is ${volatility.pct.toFixed(1)}% below your tag rate. Consider creating a new tag.`
              }
            >
              <TrendingDown className="w-3 h-3" />
              Rate {volatility.direction === "up" ? "↑" : "↓"}
              {volatility.pct.toFixed(1)}%
            </span>
          )}
          <h3 className="font-black text-slate-900 uppercase truncate text-sm tracking-tight">
            {businessName ? `${businessName} — ${tag.productName}` : tag.productName}
          </h3>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-400 tracking-wide flex-wrap">
          <span className="bg-slate-100 px-2 py-1 rounded-md text-slate-600 font-mono">
            #{tag.id.split("-").pop()}
          </span>
          <>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-1 text-slate-500">
              <Eye className="h-3 w-3" />
              {(tag.viewCount ?? 0)} view{(tag.viewCount ?? 0) !== 1 ? "s" : ""}
            </span>
          </>
          {tag.trustScoreSnapshot != null && (
            <>
              <span className="text-slate-300">|</span>
              <span className="flex items-center gap-1 text-emerald-600">
                <ShieldCheck className="h-3 w-3" />
                Trust {Math.round(tag.trustScoreSnapshot)}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 text-right px-5 pb-5 sm:pb-0 sm:py-0">
        <div>
          <p className="text-xl font-black tabular-nums tracking-tight text-slate-900">
            {formatNaira(tag.finalPrice)}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {status.label}
          </p>
        </div>
        <button
          onClick={handleCopyLink}
          disabled={isCopying}
          title="Copy link"
          className="p-2.5 rounded-xl text-slate-300 hover:text-slate-600 hover:bg-slate-100 transition-all duration-200 border border-transparent hover:border-slate-200"
        >
          {isCopying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(e, tag.id);
          }}
          disabled={isDeleting}
          className="p-2.5 rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all duration-200 border border-transparent hover:border-red-100"
        >
          {isDeleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
