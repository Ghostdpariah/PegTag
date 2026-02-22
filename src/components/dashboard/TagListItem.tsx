"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldCheck, AlertTriangle, Trash2, Loader2, Eye, TrendingDown, Copy, RefreshCw } from "lucide-react";
import { formatNaira, getValidityStatus, getLockStatusDisplay, getVolatilityInfo, VOLATILITY_THRESHOLD_PCT, type PegTagData } from "@/lib/pegtag";
import { getStateAccentColor } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { updatePegTagPriceAction } from "@/app/actions/tags";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface TagListItemProps {
  tag: PegTagData;
  isDeleting: boolean;
  onSelect: (id: string) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
  businessName?: string | null;
  brandColor?: string | null;
  currentRatesByCurrency?: Record<string, number>;
  /** Show stale rate badge (Starter+). Free tier: false. */
  showPriceChangeNotification?: boolean;
}

export function TagListItem({
  tag,
  isDeleting,
  onSelect,
  onDelete,
  businessName,
  brandColor,
  currentRatesByCurrency = {},
  showPriceChangeNotification = true,
}: TagListItemProps) {
  const router = useRouter();
  const [isCopying, setIsCopying] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showUpdateConfirm, setShowUpdateConfirm] = useState(false);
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
      toast.error("Couldn't copy link. Try again.");
    } finally {
      setIsCopying(false);
    }
  };

  const handleUpdatePrice = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setShowUpdateConfirm(false);
    try {
      const result = await updatePegTagPriceAction(tag.id);
      if (result.success) {
        toast.success(result.message ?? "Price refreshed");
        router.refresh();
      } else {
        toast.error(result.message ?? "Couldn't refresh price. Try again.");
      }
    } catch {
      toast.error("Couldn't refresh price. Try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  const validityStatus = getValidityStatus(tag.validUntil);
  const lockStatusDisplay = getLockStatusDisplay(tag.status, validityStatus);
  const canUpdatePrice = validityStatus.isNotStarted;
  const currentRate = currentRatesByCurrency[tag.pegCurrency] ?? 0;
  const volatility = getVolatilityInfo(tag.fxRateSnapshot, currentRate, tag.pegCurrency);
  const isStaleRate =
    showPriceChangeNotification &&
    validityStatus.isValid &&
    volatility != null &&
    volatility.pct >= VOLATILITY_THRESHOLD_PCT;
  const stateAccentColor = getStateAccentColor(lockStatusDisplay.variant, null);
  const isBranded = (tag.useBrandedTag ?? true) && !!brandColor && !!businessName;

  return (
    <div
      onClick={() => onSelect(tag.id)}
      className={cn(
        "group cursor-pointer rounded-xl overflow-hidden transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 active:scale-[0.995]",
        "bg-white border border-slate-200 hover:border-slate-300 hover:shadow-md",
        "relative",
      )}
    >
      {/* Left accent bar — tag state (green=active, red=expired, amber=awaiting) */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl z-10"
        style={{ backgroundColor: stateAccentColor }}
      />

      <div className="flex-1 min-w-0 pl-6 sm:pl-5 py-5">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          {tag.protectionMode === "protected" ? (
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          )}
          {isStaleRate && volatility && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200"
              title={
                canUpdatePrice
                  ? volatility.direction === "up"
                    ? `Market is ${volatility.pct.toFixed(1)}% above your tag rate. Refresh price or create a new tag.`
                    : `Market is ${volatility.pct.toFixed(1)}% below your tag rate. Refresh price or create a new tag.`
                  : volatility.direction === "up"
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
        <div className="flex items-center gap-2 text-[10px] font-mono font-medium text-slate-500 tracking-wide flex-wrap">
          <span
            className={cn(
              "shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider",
              isBranded ? "bg-slate-100 text-slate-600 border border-slate-200" : "bg-slate-100 text-slate-500 border border-slate-200",
            )}
          >
            {isBranded ? "Branded" : "PegTag"}
          </span>
          <span className="bg-slate-100 px-2 py-1 rounded-md text-slate-600 font-mono border border-slate-200">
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
              <span className="flex items-center gap-1 text-slate-600">
                <ShieldCheck className="h-3 w-3" />
                Trust {Math.round(tag.trustScoreSnapshot)}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 text-right px-5 pb-5 sm:pb-0 sm:py-0 flex-shrink-0 flex-nowrap">
        <div className="shrink-0">
          <p className="text-xl font-black tabular-nums tracking-tight text-slate-900 whitespace-nowrap">
            {formatNaira(tag.finalPrice)}
          </p>
          <span
            className={cn(
              "inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest border",
              lockStatusDisplay.colorClass,
            )}
          >
            {lockStatusDisplay.label}
          </span>
        </div>
        {canUpdatePrice && lockStatusDisplay.variant !== "PAID" && lockStatusDisplay.variant !== "PENDING_VERIFICATION" && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowUpdateConfirm(true);
              }}
              disabled={isUpdating}
              title="Refresh price with current market rate"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-medium text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all duration-200"
            >
              {isUpdating ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              ) : (
                <RefreshCw className="h-4 w-4 shrink-0" />
              )}
              Refresh price
            </button>
            <AlertDialog open={showUpdateConfirm} onOpenChange={setShowUpdateConfirm}>
              <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Refresh price?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Recalculate this tag&apos;s price using the current market rate. Your cost and margin stay the same.
                    The new price will apply when you share the link.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleUpdatePrice} disabled={isUpdating}>
                    {isUpdating ? "Refreshing…" : "Refresh price"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
        <button
          type="button"
          onClick={handleCopyLink}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={isCopying}
          title="Copy link"
          className="p-2.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all duration-200"
        >
          {isCopying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(e, tag.id);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={isDeleting}
          className="p-2.5 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all duration-200"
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
