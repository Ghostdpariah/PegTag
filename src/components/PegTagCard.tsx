import {
  formatNaira,
  formatTagDate,
  getValidityStatus,
  type PegTagData,
} from "@/lib/pegtag";
import { PegTagLogo } from "./PegTagLogo";
import { Clock, ShieldCheck, Tag, Receipt, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { type SubscriptionTier, PRICING_TIERS } from "@/lib/tiers";

interface PegTagCardProps {
  tag: PegTagData;
  className?: string;
  merchantTier?: SubscriptionTier;
  customLogo?: string | null;
  customColor?: string;
  businessName?: string | null;
}

function buildLogoUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return "";
  return path.startsWith("http")
    ? path
    : `${base}/storage/v1/object/public/logos/${path}`;
}

export function PegTagCard({
  tag,
  className,
  merchantTier = "free",
  customLogo,
  customColor = "#ea580c",
  businessName,
}: PegTagCardProps) {
  const { isValid, label, color } = getValidityStatus(tag.validUntil);
  const branding = PRICING_TIERS[merchantTier].branding;
  const isProtected = tag.protectionMode === "protected";

  const vatLabel = tag.includesVat ? "VAT inclusive" : "VAT exclusive";
  const isBranded = branding !== "pegtag" && (customLogo || businessName);

  return (
    <div
      id="tag-receipt"
      className={cn(
        "bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-xl shadow-slate-200/40 w-full max-w-sm mx-auto",
        "transition-shadow duration-200 hover:shadow-xl hover:shadow-slate-200/50",
        className,
      )}
    >
      {/* Branding header */}
      <div
        className="px-6 py-5 text-white flex justify-between items-start"
        style={{ backgroundColor: customColor }}
      >
        <div className="min-w-0 flex-1">
          {isBranded && customLogo ? (
            <img
              src={buildLogoUrl(customLogo)}
              alt={businessName || "Store logo"}
              className="h-10 w-auto max-w-[120px] object-contain object-left mb-3"
            />
          ) : branding === "white_label" && businessName ? (
            <span className="text-sm font-bold text-white/95 truncate block">
              {businessName}
            </span>
          ) : (
            <div className="opacity-95">
              <PegTagLogo theme="dark" size="md" />
            </div>
          )}
          <div
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold tracking-widest",
              isBranded ? "bg-white/20 border border-white/30" : "bg-white/15 border border-white/20",
            )}
          >
            <Tag className="h-3 w-3 shrink-0" /> {tag.id.split("-").pop()}
          </div>
        </div>
        <div className="text-right shrink-0 ml-4">
          <p className="text-[9px] font-semibold uppercase text-white/80 tracking-widest">
            Locked Rate
          </p>
          <p className="text-base font-bold tabular-nums">
            ₦{tag.fxRateSnapshot.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div>
          <h3 className="text-xl font-bold text-slate-900 leading-tight break-words tracking-tight">
            {businessName && isBranded
              ? `${businessName} — ${tag.productName}`
              : tag.productName}
          </h3>
          <p className="text-xs font-medium text-slate-500 mt-1.5 uppercase tracking-wide">
            Input:{" "}
            {tag.pegCurrency === "USD"
              ? "$"
              : tag.pegCurrency === "GBP"
                ? "£"
                : "€"}
            {tag.costInput.toLocaleString()}
          </p>
        </div>

        <div className="py-4 px-4 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">
                Final Price
              </span>
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {formatNaira(tag.finalPrice)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <Receipt className="h-3 w-3 shrink-0" />
              <span className="text-[10px] font-medium uppercase tracking-wide">
                {vatLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider",
              color,
            )}
          >
            {isValid ? (
              <Clock className="h-3 w-3" />
            ) : (
              <XCircle className="h-3 w-3" />
            )}
            {label}
          </div>

          {isProtected && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
              <ShieldCheck className="h-3 w-3 shrink-0" />
              <span className="text-[10px] font-semibold uppercase tracking-wider">
                Auto-Pegged
              </span>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100">
          <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider text-center">
            {isValid
              ? `Valid until ${formatTagDate(tag.validUntil)}`
              : "Price expired"}
          </p>
        </div>
      </div>
    </div>
  );
}
