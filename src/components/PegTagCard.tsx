"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  formatNaira,
  formatTagDate,
  getValidityStatus,
  type PegTagData,
} from "@/lib/pegtag";
import { PegTagLogo } from "./PegTagLogo";
import { Clock, ShieldCheck, Tag, Receipt, XCircle, Eye, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { type SubscriptionTier, PRICING_TIERS } from "@/lib/tiers";
import { PEGTAG_BRAND_COLOR } from "@/lib/brand";
import { QRCodeSVG } from "qrcode.react";

interface PegTagCardProps {
  tag: PegTagData;
  className?: string;
  merchantTier?: SubscriptionTier;
  customLogo?: string | null;
  customColor?: string;
  businessName?: string | null;
  useBrandedTag?: boolean; // Override: false = force PegTag branding
  /** Base URL for verify link (default: current origin or pegtag.io) */
  verifyBaseUrl?: string;
  /** Hide Copy link (e.g. for landing page demo where lock doesn't exist) */
  hideCopyLink?: boolean;
}

function buildLogoUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return "";
  return path.startsWith("http")
    ? path
    : `${base}/storage/v1/object/public/logos/${path}`;
}

function getVerifyUrl(lockId: string, baseUrl?: string): string {
  const base = baseUrl ?? (typeof window !== "undefined" ? window.location.origin : "https://pegtag.io");
  return `${base.replace(/\/$/, "")}/verify/${lockId}`;
}

export function PegTagCard({
  tag,
  className,
  merchantTier = "free",
  customLogo,
  customColor = "#ea580c",
  businessName,
  useBrandedTag: useBrandedTagProp,
  verifyBaseUrl,
  hideCopyLink = false,
}: PegTagCardProps) {
  const verifyUrl = getVerifyUrl(tag.id, verifyBaseUrl);
  const [isCopying, setIsCopying] = useState(false);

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
  const { isValid, label, color, isNotStarted, validityMinutes } = getValidityStatus(
    tag.validUntil,
    tag.validityMinutes,
  );
  const branding = PRICING_TIERS[merchantTier].branding;
  const isProtected = tag.protectionMode === "protected";

  const vatLabel = tag.includesVat ? "VAT inclusive" : "VAT exclusive";
  const tierAllowsBranded = branding !== "pegtag" && (customLogo || businessName);
  const isBranded =
    (useBrandedTagProp ?? tag.useBrandedTag ?? true) && tierAllowsBranded;
  const brandColor = isBranded ? customColor : PEGTAG_BRAND_COLOR;

  return (
    <div
      id="tag-receipt"
      className={cn(
        "relative bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-xl shadow-slate-200/40 w-full max-w-sm mx-auto",
        "transition-shadow duration-200 hover:shadow-xl hover:shadow-slate-200/50",
        className,
      )}
    >
      {/* Brand header — PegTag or merchant color */}
      <div
        className="px-6 py-5 text-white flex justify-between items-start"
        style={{ backgroundColor: brandColor }}
      >
        <div className="min-w-0 flex-1">
          {isBranded && customLogo ? (
            <img
              src={buildLogoUrl(customLogo)}
              alt={businessName || "Store logo"}
              className="h-10 w-auto max-w-[120px] object-contain object-left mb-3"
              crossOrigin="anonymous"
            />
          ) : branding === "white_label" && businessName ? (
            <span className="text-sm font-bold text-white/95 truncate block mb-3">
              {businessName}
            </span>
          ) : (
            <div className="opacity-95 mb-3">
              <PegTagLogo theme="dark" size="md" />
            </div>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold tracking-widest",
                isBranded ? "bg-white/20 border border-white/30" : "bg-white/15 border border-white/20",
              )}
            >
              <Tag className="h-3 w-3 shrink-0" /> {tag.id.split("-").pop()}
            </div>
            {!isBranded && (
              <span className="text-[9px] font-semibold uppercase tracking-widest text-white/80">
                PegTag
              </span>
            )}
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

      <div className="p-6 space-y-5 bg-white">
        <div>
          <h3 className="text-xl font-bold text-slate-900 leading-tight break-words tracking-tight">
            {businessName ? `${businessName} — ${tag.productName}` : tag.productName}
          </h3>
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
            {isNotStarted ? (
              <Clock className="h-3 w-3" />
            ) : isValid ? (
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

        <div className="flex items-center gap-1.5 text-[10px] text-slate-500" data-capture-hide="views">
          <Eye className="h-3.5 w-3.5" />
          <span>{(tag.viewCount ?? 0)} view{(tag.viewCount ?? 0) !== 1 ? "s" : ""}</span>
        </div>

        <div className="pt-4 flex items-center justify-between gap-4 border-t border-slate-100">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
              Lock validity
            </p>
            <p className="text-[10px] text-slate-600 font-medium mt-0.5 break-words">
              {isNotStarted
                ? (tag.validityMinutes ?? validityMinutes) != null
                  ? isProtected
                    ? `Buyer must complete payment within ${tag.validityMinutes ?? validityMinutes} min after agreeing to pay`
                    : `Buyer must complete payment within ${tag.validityMinutes ?? validityMinutes} min after agreeing to pay (+24h to upload proof)`
                  : "Starts when buyer opens link"
                : isValid
                  ? `Buyer must complete payment within ${tag.validityMinutes ?? validityMinutes ?? 10} min after agreeing to pay`
                  : "Payment window expired — buyer did not complete in time"}
            </p>
          </div>
          <div className="shrink-0 flex flex-col items-center gap-2">
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <QRCodeSVG value={verifyUrl} size={64} level="M" includeMargin={false} />
            </div>
            {!hideCopyLink && (
              <button
                onClick={handleCopyLink}
                disabled={isCopying}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 hover:text-slate-700 transition-colors"
              >
                <Copy className="h-3 w-3 shrink-0" />
                Copy link
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
