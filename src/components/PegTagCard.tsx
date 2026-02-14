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
}

export function PegTagCard({
  tag,
  className,
  merchantTier = "free",
  customLogo,
  customColor = "#ea580c",
}: PegTagCardProps) {
  const { isValid, label, variant, color } = getValidityStatus(tag.validUntil);
  const branding = PRICING_TIERS[merchantTier].branding;
  const isProtected = tag.protectionMode === "protected";

  const vatLabel = tag.includesVat ? "VAT inclusive" : "VAT exclusive";

  return (
    <div
      id="tag-receipt"
      className={cn(
        "bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-xl shadow-slate-200/50 w-full max-w-sm mx-auto transition-shadow hover:shadow-2xl hover:shadow-slate-200/60",
        className,
      )}
    >
      {/* 1. BRANDING HEADER */}
      <div
        className="p-5 text-white flex justify-between items-start transition-colors"
        style={{ backgroundColor: customColor }}
      >
        <div>
          {branding !== "pegtag" && customLogo ? (
            <img
              src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${customLogo}`}
              alt="Store Logo"
              className="h-8 w-auto object-contain mb-2"
            />
          ) : branding === "white_label" ? (
            <span className="text-sm font-bold text-white/90">Your Brand</span>
          ) : (
            <div className="scale-75 origin-top-left opacity-90">
              <PegTagLogo theme="dark" />
            </div>
          )}

          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-sm border border-white/20 text-[10px] font-mono font-bold tracking-widest text-white/95">
            <Tag className="h-3 w-3" /> {tag.id.split("-").pop()}
          </div>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-black uppercase text-white/70 tracking-widest">
            Locked Rate
          </p>
          <p className="text-lg font-bold tabular-nums leading-tight">
            ₦{tag.fxRateSnapshot.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div>
          <h3 className="text-xl font-black text-slate-900 uppercase leading-tight break-words tracking-tight">
            {tag.productName}
          </h3>
          <p className="text-xs font-semibold text-slate-400 mt-2 uppercase tracking-wide">
            Input:{" "}
            {tag.pegCurrency === "USD"
              ? "$"
              : tag.pegCurrency === "GBP"
                ? "£"
                : "€"}
            {tag.costInput.toLocaleString()}
          </p>
        </div>

        <div className="py-4 px-4 -mx-1 rounded-2xl bg-slate-50/80 border border-slate-100">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-baseline">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Final Price
              </span>
              <span className="text-3xl font-black text-orange-600 tracking-tight">
                {formatNaira(tag.finalPrice)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <Receipt className="h-3 w-3" />
              <span className="text-[10px] font-semibold uppercase tracking-wide">
                {vatLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest",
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
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
              <ShieldCheck className="h-3 w-3" />
              <span className="text-[10px] font-black uppercase tracking-widest">
                Auto-Pegged
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 text-center border-t border-slate-100">
          <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-widest">
            {isValid
              ? `Valid until ${formatTagDate(tag.validUntil)}`
              : "Price expired"}
          </p>
        </div>
      </div>
    </div>
  );
}
