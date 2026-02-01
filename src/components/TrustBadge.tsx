import { ShieldCheck, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { type PricingMode } from "@/lib/pegtag";

interface TrustBadgeProps {
  mode: PricingMode;
  className?: string;
}

export function TrustBadge({ mode, className }: TrustBadgeProps) {
  const isProtected = mode === "protected";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest",
        isProtected
          ? "bg-green-50 border-green-100 text-green-700"
          : "bg-amber-50 border-amber-100 text-amber-700",
        className,
      )}
    >
      {isProtected ? (
        <>
          <ShieldCheck className="h-3 w-3" />
          <span>Oracle Verified</span>
        </>
      ) : (
        <>
          <AlertCircle className="h-3 w-3" />
          <span>Manual Rate</span>
        </>
      )}
    </div>
  );
}
