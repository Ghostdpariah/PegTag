import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NudgeBannerProps {
  variant: "disputes" | "upgrade";
  disputesAway?: number;
  manualDisputeRate?: number;
  estimatedSavings?: string;
  onUpgradeClick?: () => void;
}

export function NudgeBanner({
  variant,
  disputesAway = 0,
  manualDisputeRate = 0,
  estimatedSavings = "",
  onUpgradeClick,
}: NudgeBannerProps) {
  if (variant === "disputes" && disputesAway > 0 && disputesAway <= 5) {
    return (
      <Link
        href="/dashboard/disputes"
        className="block bg-gradient-to-r from-amber-50 to-orange-50/50 border border-amber-200/80 rounded-2xl p-4 hover:from-amber-100 hover:to-orange-50 hover:border-amber-300 transition-all duration-200 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-900">
              Verify pending manual proofs to maintain your Trust Score.
            </p>
            <span className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-amber-700">
              Go to Dispute Center <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "upgrade" && manualDisputeRate > 0 && estimatedSavings) {
    return (
      <div className="bg-gradient-to-r from-amber-50 to-orange-50/30 border border-amber-100 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-amber-900">
            Your manual dispute rate is {Math.round(manualDisputeRate)}%.
          </p>
          <p className="text-sm text-amber-800 mt-0.5">
            Switching to Paystack could save you {estimatedSavings}/month in
            lost time.
          </p>
          {onUpgradeClick && (
            <Button
              variant="outline"
              size="sm"
              className="mt-2 border-amber-300 text-amber-800 hover:bg-amber-100"
              onClick={onUpgradeClick}
            >
              Upgrade to Paystack
            </Button>
          )}
        </div>
      </div>
    );
  }

  return null;
}
