"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, AlertTriangle, ArrowRight, Tag, MessageCircle, Loader2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatNaira } from "@/lib/pegtag";
import { acceptPriceRequestAction, rejectPriceRequestAction } from "@/app/actions/negotiation";
import { toast } from "sonner";

type BuyerLockedNotification = {
  id: string;
  type: string;
  lock_id: string;
  product_name: string | null;
  final_price: number | null;
  created_at: string;
};

type PriceRequest = {
  id: string;
  lock_id: string;
  proposed_price: number;
  note: string | null;
  product_name: string | null;
  created_at: string;
};

interface AlertsIconPopoverProps {
  disputesAway: number;
  manualDisputeRate: number;
  estimatedSavings: string;
  onUpgradeClick?: () => void;
  buyerLockedNotifications?: BuyerLockedNotification[];
  priceRequests?: PriceRequest[];
  staleRateCount?: number;
  /** Growth/Business have VolatilityReportCard—skip stale rates in popover */
  hideStaleRatesInPopover?: boolean;
  className?: string;
}

export function AlertsIconPopover({
  disputesAway,
  manualDisputeRate,
  estimatedSavings,
  onUpgradeClick,
  buyerLockedNotifications = [],
  priceRequests = [],
  staleRateCount = 0,
  hideStaleRatesInPopover = false,
  className,
}: AlertsIconPopoverProps) {
  const router = useRouter();
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const hasDisputesAlert = disputesAway > 0 && disputesAway <= 2;
  const hasUpgradeAlert = manualDisputeRate >= 20 && estimatedSavings;
  const buyerLocked = buyerLockedNotifications.slice(0, 3);
  const hasBuyerLocked = buyerLocked.length > 0;
  const activePriceRequests = priceRequests.filter((r) => !dismissedIds.has(r.id));
  const hasPriceRequests = activePriceRequests.length > 0;
  const hasStaleRates = !hideStaleRatesInPopover && staleRateCount > 0;
  const hasAnyAlert = hasDisputesAlert || hasUpgradeAlert || hasBuyerLocked || hasPriceRequests || hasStaleRates;

  const handleAccept = async (req: PriceRequest) => {
    setRespondingId(req.id);
    try {
      const result = await acceptPriceRequestAction(req.id);
      if (result.success) {
        setDismissedIds((prev) => new Set(prev).add(req.id));
        toast.success(`Price updated to ${formatNaira(req.proposed_price)}`);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Something went wrong.");
    } finally {
      setRespondingId(null);
    }
  };

  const handleReject = async (req: PriceRequest) => {
    setRespondingId(req.id);
    try {
      const result = await rejectPriceRequestAction(req.id);
      if (result.success) {
        setDismissedIds((prev) => new Set(prev).add(req.id));
        toast.success("Request rejected");
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Something went wrong.");
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-8 rounded-md text-slate-500 hover:text-slate-700 relative",
            hasAnyAlert && "text-amber-600 hover:text-amber-700",
            className,
          )}
          aria-label="View alerts"
        >
          <Bell className="h-4 w-4" />
          {hasAnyAlert && (
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-500" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="p-3 border-b border-slate-100">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Alerts
          </span>
        </div>
        <div className="max-h-64 overflow-y-auto">
          {hasPriceRequests && activePriceRequests.map((req) => (
            <div
              key={req.id}
              className="flex items-start gap-3 p-4 border-b border-slate-100 last:border-0"
            >
              <MessageCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800">
                  Negotiation: {req.product_name || "Product"} — {formatNaira(req.proposed_price)}
                </p>
                {req.note && (
                  <p className="text-xs text-slate-500 mt-1 truncate" title={req.note}>
                    &ldquo;{req.note}&rdquo;
                  </p>
                )}
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    variant="default"
                    className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => handleAccept(req)}
                    disabled={respondingId !== null}
                  >
                    {respondingId === req.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3 h-3 mr-1" />
                        Accept
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs border-slate-200"
                    onClick={() => handleReject(req)}
                    disabled={respondingId !== null}
                  >
                    {respondingId === req.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <>
                        <X className="w-3 h-3 mr-1" />
                        Reject
                      </>
                    )}
                  </Button>
                  <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs text-slate-600 ml-auto">
                    <Link href={`/verify/${req.lock_id}`}>
                      View <ArrowRight className="w-3 h-3 ml-0.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {hasBuyerLocked && buyerLocked.map((n) => (
            <Link
              key={n.id}
              href={`/verify/${n.lock_id}`}
              className="flex items-start gap-3 p-4 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
            >
              <Tag className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Buyer locked: {n.product_name || "Product"}
                  {n.final_price != null && (
                    <span className="font-semibold text-slate-900"> — {formatNaira(n.final_price)}</span>
                  )}
                </p>
                <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-emerald-700">
                  View lock <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
          ))}
          {hasDisputesAlert && (
            <Link
              href="/dashboard/disputes"
              className="flex items-start gap-3 p-4 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Verify pending manual proofs to maintain your Trust Score.
                </p>
                <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-amber-700">
                  Go to Dispute Center <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
          )}
          {hasStaleRates && (
            <Link
              href="/create"
              className="flex items-start gap-3 p-4 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
            >
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {staleRateCount} tag{staleRateCount === 1 ? "" : "s"} {staleRateCount === 1 ? "has" : "have"} a rate
                  more than 3% from current market. Create new tag{staleRateCount === 1 ? "" : "s"} to show accurate prices.
                </p>
                <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-amber-700">
                  Create new tag <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
          )}
          {hasUpgradeAlert && (
            <div className="flex items-start gap-3 p-4 border-b border-slate-100 last:border-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Manual dispute rate is {Math.round(manualDisputeRate)}%.
                  Switching to Paystack could save {estimatedSavings}/month.
                </p>
                {onUpgradeClick && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 border-amber-300 text-amber-800 hover:bg-amber-50"
                    onClick={onUpgradeClick}
                  >
                    Upgrade to Paystack
                  </Button>
                )}
              </div>
            </div>
          )}
          {!hasAnyAlert && (
            <div className="p-6 text-center">
              <p className="text-sm text-slate-500 font-medium">
                No alerts. You&apos;re all set.
              </p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
