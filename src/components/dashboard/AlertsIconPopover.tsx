"use client";

import { Bell, AlertTriangle, ArrowRight, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatNaira } from "@/lib/pegtag";

type BuyerLockedNotification = {
  id: string;
  type: string;
  lock_id: string;
  product_name: string | null;
  final_price: number | null;
  created_at: string;
};

interface AlertsIconPopoverProps {
  disputesAway: number;
  manualDisputeRate: number;
  estimatedSavings: string;
  onUpgradeClick?: () => void;
  buyerLockedNotifications?: BuyerLockedNotification[];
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
  staleRateCount = 0,
  hideStaleRatesInPopover = false,
  className,
}: AlertsIconPopoverProps) {
  const hasDisputesAlert = disputesAway > 0 && disputesAway <= 2;
  const hasUpgradeAlert = manualDisputeRate >= 20 && estimatedSavings;
  const buyerLocked = buyerLockedNotifications.slice(0, 3);
  const hasBuyerLocked = buyerLocked.length > 0;
  const hasStaleRates = !hideStaleRatesInPopover && staleRateCount > 0;
  const hasAnyAlert = hasDisputesAlert || hasUpgradeAlert || hasBuyerLocked || hasStaleRates;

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
