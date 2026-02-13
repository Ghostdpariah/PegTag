// src/components/PegTagCard.tsx
import {
  formatNaira,
  formatTagDate,
  getValidityStatus,
  type PegTagData,
} from "@/lib/pegtag";
import { PegTagLogo } from "./PegTagLogo";
import { CheckCircle2, Clock, ShieldCheck, Tag, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { type SubscriptionTier, PRICING_TIERS } from "@/lib/tiers";

interface PegTagCardProps {
  tag: PegTagData;
  className?: string;
  merchantTier?: SubscriptionTier;
  // ✅ Added Branding Props
  customLogo?: string | null;
  customColor?: string;
}

export function PegTagCard({
  tag,
  className,
  merchantTier = "free",
  customLogo,
  customColor = "#ea580c", // Default to PegTag Orange
}: PegTagCardProps) {
  const { isValid, label, variant, color } = getValidityStatus(tag.validUntil);
  const branding = PRICING_TIERS[merchantTier].branding;
  const isWhiteLabel = branding === "white_label";
  const isProtected = tag.protectionMode === "protected";

  return (
    <div
      id="tag-receipt"
      className={cn(
        "bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-xl w-full max-w-sm mx-auto",
        className,
      )}
    >
      {/* 1. BRANDING HEADER (White Label & Custom Logo Logic) */}
      <div
        className="p-5 text-white flex justify-between items-start transition-colors"
        style={{ backgroundColor: customColor }} // ✅ Dynamic Brand Color
      >
        <div>
          {/* Logo Logic */}
          {branding === "white_label" ? (
            <div className="font-black text-lg tracking-widest uppercase opacity-90">
              SECURE LEDGER
            </div>
          ) : branding === "custom_logo" && customLogo ? (
            // ✅ Render Custom Logo if available and allowed
            <img
              src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${customLogo}`}
              alt="Store Logo"
              className="h-8 w-auto object-contain mb-2"
            />
          ) : (
            // ✅ Default Fallback
            <div className="scale-75 origin-top-left opacity-90">
              <PegTagLogo theme="dark" />
            </div>
          )}

          <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[10px] font-mono font-bold tracking-widest text-white/90">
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

      <div className="p-6 space-y-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase leading-none break-words">
            {tag.productName}
          </h3>
          <p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-wide">
            Input:{" "}
            {tag.pegCurrency === "USD"
              ? "$"
              : tag.pegCurrency === "GBP"
                ? "£"
                : "€"}
            {tag.costInput.toLocaleString()}
          </p>
        </div>

        <div className="py-4 border-y border-dashed border-slate-200">
          <div className="flex justify-between items-baseline">
            <span className="text-xs font-black uppercase text-slate-400 tracking-widest">
              Final Price
            </span>
            <span className="text-4xl font-black text-orange-600 tracking-tighter">
              {formatNaira(tag.finalPrice)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-black uppercase tracking-widest",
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
            <div className="flex items-center gap-1.5 text-emerald-600">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">
                Auto-Pegged
              </span>
            </div>
          )}
        </div>

        <div className="text-center">
          <p className="text-[9px] text-slate-300 font-bold uppercase tracking-widest">
            {isValid
              ? `Valid until ${formatTagDate(tag.validUntil)}`
              : "Price expired"}
          </p>
        </div>
      </div>
    </div>
  );
}
