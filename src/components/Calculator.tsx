// src/components/Calculator.tsx
"use client";

import { useState, useEffect, useCallback, useRef, useMemo, memo } from "react";
import { Loader2, Lock, Crown, Tag, ShieldAlert, Info, ShieldCheck, CreditCard, SlidersHorizontal, AlertTriangle, ImagePlus, Upload, X, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { type OracleStatus } from "./OracleRateDisplay";
import { ModeToggle } from "./ModeToggle";
import { PegTagCard } from "./PegTagCard";
import { DownloadReceiptButton } from "./DownloadReceiptButton";
import { AddTagToImageButton } from "./AddTagToImageButton";
import { type CurrencyCode, type PegTagData, formatNaira, VOLATILITY_THRESHOLD_PCT } from "@/lib/pegtag";
import {
  computeFinalPrice,
  computeMarginFromFinalPrice,
  computeProfitNaira,
  getEffectiveRate,
  type MarginMode,
} from "@/lib/pricing-formula";
import { getPaystackChargeAmount, getMerchantReceivesFromCharge } from "@/lib/paystack-fee";
import { createPegTagAction, uploadProductImageAction } from "../app/actions/tags";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import { BankDetailsDialog } from "./BankDetailsDialog";
import { Switch } from "@/components/ui/switch";
import { InfoPopover } from "@/components/ui/info-popover";
import { Dialog, DialogContent, DialogTitle, DialogHeader } from "@/components/ui/dialog";
import { motion } from "framer-motion";

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  GBP: "£",
  EUR: "€",
  CNY: "¥",
  NGN: "₦",
};

const CURRENCY_FLAGS: Record<string, string> = {
  USD: "🇺🇸",
  GBP: "🇬🇧",
  EUR: "🇪🇺",
  CNY: "🇨🇳",
  NGN: "🇳🇬",
};

const CURRENCIES_PROTECTED = ["USD", "GBP", "EUR", "CNY", "NGN"] as const;
const CURRENCIES_UNPROTECTED = ["NGN", "USD", "GBP", "EUR", "CNY"] as const;

// Live rate ticker: updates every second when fresh, feels alive
function LiveRateTicker({ lastFetch, isLive }: { lastFetch: Date | null; isLive: boolean }) {
  const [timeAgo, setTimeAgo] = useState("—");

  useEffect(() => {
    if (!lastFetch) return;
    const update = () => {
      const sec = Math.floor((Date.now() - lastFetch.getTime()) / 1000);
      if (sec < 5) setTimeAgo("Just now");
      else if (sec < 60) setTimeAgo(`${sec}s ago`);
      else setTimeAgo(`${Math.floor(sec / 60)}m ago`);
    };
    update();
    const interval = isLive ? 1000 : 5000;
    const t = setInterval(update, interval);
    return () => clearInterval(t);
  }, [lastFetch, isLive]);

  return (
    <motion.span
      key={timeAgo}
      initial={{ opacity: 0.7 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "text-[9px] font-semibold tabular-nums",
        isLive ? "text-emerald-600" : "text-slate-500",
      )}
    >
      {timeAgo}
    </motion.span>
  );
}

// --- Sub-components (memoized for performance) ---
const CalculatorFXSection = memo(function CalculatorFXSection({
  pegCurrency,
  setPegCurrency,
  uiMode,
  oracle,
  lastFetch,
  manualRate,
  setManualRate,
  devControls,
}: {
  pegCurrency: CurrencyCode;
  setPegCurrency: (c: CurrencyCode) => void;
  uiMode: "protected" | "manual";
  oracle: { rate: number; status: OracleStatus };
  lastFetch: Date | null;
  manualRate: string;
  setManualRate: (s: string) => void;
  devControls?: React.ReactNode;
}) {
  // Show LIVE badge and pulse whenever we have rate data (LIVE_*, STALE = still showing a rate; only hide for LOADING/FALLBACK)
  const isLive = ["LIVE", "LIVE_SINGLE", "LIVE_TRIANGULATED", "STALE"].includes(oracle.status);
  const rateValue = oracle.rate > 0 ? Math.round(oracle.rate).toLocaleString() : "";
  // Phase 4–style: FX rate block full width when protected so it feels live and prominent (not squeezed next to Currency).
  return (
    <div className="grid gap-3 grid-cols-1">
      <div className="space-y-1.5">
        <Label className="text-[9px] font-black uppercase text-slate-400">Currency</Label>
        <Select value={pegCurrency} onValueChange={(v) => setPegCurrency(v as CurrencyCode)}>
          <SelectTrigger className="h-10 rounded-lg font-bold">
            <SelectValue placeholder="Currency" />
          </SelectTrigger>
          <SelectContent>
            {(uiMode === "manual" ? CURRENCIES_UNPROTECTED : CURRENCIES_PROTECTED).map((c) => (
              <SelectItem key={c} value={c}>
                <span className="flex items-center gap-2">
                  <span>{CURRENCY_FLAGS[c]}</span>
                  <span>{c}</span>
                  <span className="text-slate-400 text-[10px]">{CURRENCY_SYMBOLS[c]}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {uiMode === "protected" && (
        <div className="relative overflow-visible space-y-2 rounded-xl p-3 -m-2 transition-all duration-300">
          {/* Header row: FX Rate + LIVE badge | time ago */}
          <div className="relative flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <Label className="text-[9px] font-black uppercase text-slate-400">FX Rate</Label>
              {isLive && (
                <motion.span
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 border border-emerald-300/50"
                  title="Live market rate — refreshes every 60s"
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 animate-live-dot-ping" />
                    <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-emerald-400/60" />
                  </span>
                  LIVE
                </motion.span>
              )}
            </div>
            <LiveRateTicker lastFetch={lastFetch} isLive={isLive} />
          </div>
          <div className="relative flex items-baseline gap-2 mt-1">
            <div className="min-h-[2.5rem] flex flex-col justify-center">
              {oracle.status === "LOADING" ? (
                <div className="flex items-center gap-2 text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm font-semibold animate-pulse">Loading rate…</span>
                </div>
              ) : (
                <motion.div
                  key={oracle.rate}
                  initial={{ opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  className={cn(
                    "relative flex items-baseline gap-1 rounded-lg px-1 -mx-1 text-slate-900",
                    isLive && "animate-live-rate-soft",
                  )}
                >
                  <span className="text-2xl font-black tracking-tight tabular-nums">
                    ₦{rateValue}
                  </span>
                  <span className="text-xs font-bold text-slate-500">/{pegCurrency}</span>
                </motion.div>
              )}
            </div>
          </div>
          {devControls && (
            <div className="relative mt-2 flex flex-wrap items-center gap-2 border-t border-slate-200/60 pt-2">
              {devControls}
            </div>
          )}
        </div>
      )}
      {uiMode === "manual" && pegCurrency !== "NGN" && (
        <div className="space-y-2 rounded-xl border border-amber-200/60 bg-amber-50/30 p-3 -m-2">
          <Label className="text-[9px] font-black uppercase text-slate-400">
            Your rate (₦/{pegCurrency})
          </Label>
          <p className="text-[10px] text-amber-800 font-medium leading-relaxed">
            Unprotected does not keep you covered when the exchange rate moves against you. Your profit margin and replacement cost are at risk (restocking may cost more).
          </p>
          <Input
            type="number"
            inputMode="decimal"
            min={1}
            placeholder={oracle.rate > 0 ? String(Math.round(oracle.rate)) : "e.g. 1650"}
            value={manualRate}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "" || /^\d*\.?\d*$/.test(v)) setManualRate(v);
            }}
            className="h-10 font-mono font-bold bg-white"
          />
        </div>
      )}
    </div>
  );
});

const canChooseBranding = (tier: SubscriptionTier) =>
  tier === "starter" || tier === "growth" || tier === "business";

const CalculatorBrandingSection = memo(function CalculatorBrandingSection({
  useBrandedTag,
  setUseBrandedTag,
  merchantTier,
  hasBranding,
}: {
  useBrandedTag: boolean;
  setUseBrandedTag: (v: boolean) => void;
  merchantTier: SubscriptionTier;
  hasBranding: boolean;
}) {
  if (!canChooseBranding(merchantTier)) return null;
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <Label className="text-xs font-bold uppercase text-slate-700">Tag style</Label>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setUseBrandedTag(false)}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border-2 text-sm font-semibold transition-all",
            !useBrandedTag
              ? "border-orange-500 bg-orange-50 text-orange-700"
              : "border-slate-200 bg-white text-slate-500 hover:border-slate-300",
          )}
        >
          <Tag className="h-4 w-4 shrink-0" />
          PegTag
        </button>
        <button
          type="button"
          onClick={() => setUseBrandedTag(true)}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border-2 text-sm font-semibold transition-all",
            useBrandedTag
              ? "border-orange-500 bg-orange-50 text-orange-700"
              : "border-slate-200 bg-white text-slate-500 hover:border-slate-300",
          )}
        >
          <Crown className="h-4 w-4 shrink-0" />
          Branded
        </button>
      </div>
      {useBrandedTag && !hasBranding ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 p-3">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 font-medium">
            Set your logo or business name in{" "}
            <a href="/dashboard" className="underline font-semibold hover:text-amber-900">
              Brand Settings
            </a>{" "}
            to use a branded tag, or switch to PegTag branding.
          </p>
        </div>
      ) : (
        <p className="text-[10px] text-slate-500 font-medium">
          {useBrandedTag ? "Shows your logo and business name" : "Shows PegTag branding"}
        </p>
      )}
    </div>
  );
});

const CalculatorPriceNegotiableSection = memo(function CalculatorPriceNegotiableSection({
  priceNegotiable,
  setPriceNegotiable,
}: {
  priceNegotiable: boolean;
  setPriceNegotiable: (v: boolean) => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="negotiable-toggle" className="text-xs font-bold uppercase text-slate-700 cursor-pointer">
          Price negotiable
        </Label>
        <Switch id="negotiable-toggle" checked={priceNegotiable} onCheckedChange={setPriceNegotiable} />
      </div>
      <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
        {priceNegotiable
          ? "Buyers can request a different price before locking. You can accept or reject in your dashboard."
          : "Final price only. Buyers must lock and pay at the displayed price."}
      </p>
    </div>
  );
});

const CalculatorVatSection = memo(function CalculatorVatSection({
  includeVat,
  setIncludeVat,
}: {
  includeVat: boolean;
  setIncludeVat: (v: boolean) => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-amber-100 bg-amber-50/50 p-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="vat-toggle" className="text-xs font-bold uppercase text-slate-700 cursor-pointer">
          Include VAT (7.5%)
        </Label>
        <Switch id="vat-toggle" checked={includeVat} onCheckedChange={setIncludeVat} />
      </div>
      {includeVat && (
        <div className="flex gap-2 text-[10px] text-amber-800">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <p className="font-medium leading-relaxed">
            VAT (7.5%) applies only if you are registered with FIRS. Under the Finance Act 2020 and Nigeria Tax
            Act 2025, registration is required when your annual taxable turnover reaches ₦25 million or more. If
            you are below that threshold or not registered, you must not charge VAT. Verify your status with FIRS
            before using this option.
          </p>
        </div>
      )}
    </div>
  );
});

const PRODUCT_IMAGE_MAX_MB = 10;
const PRODUCT_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

const CalculatorProductImageSection = memo(function CalculatorProductImageSection({
  productImageFile,
  productImagePreviewUrl,
  onFileChange,
  onClear,
}: {
  productImageFile: File | null;
  productImagePreviewUrl: string | null;
  onFileChange: (file: File | null) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) {
        onFileChange(null);
        return;
      }
      if (file.size > PRODUCT_IMAGE_MAX_MB * 1024 * 1024) {
        return; // validation message shown in UI
      }
      onFileChange(file);
    },
    [onFileChange],
  );
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="flex items-center gap-2">
        <ImagePlus className="w-4 h-4 text-slate-500 shrink-0" aria-hidden />
        <div>
          <Label className="text-[9px] font-black uppercase text-slate-500">Product image (optional)</Label>
          <p className="text-[10px] text-slate-400 mt-0.5">Shown on your store. Max {PRODUCT_IMAGE_MAX_MB}MB — we resize for best quality.</p>
        </div>
      </div>
      {!productImageFile ? (
        <label className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-white p-6 cursor-pointer hover:border-orange-300 hover:bg-orange-50/30 transition-colors">
          <input
            ref={inputRef}
            type="file"
            accept={PRODUCT_IMAGE_ACCEPT}
            onChange={handleFileChange}
            className="sr-only"
          />
          <Upload className="w-8 h-8 text-slate-400 mb-2" aria-hidden />
          <span className="text-xs font-medium text-slate-600">Choose JPEG, PNG or WebP</span>
        </label>
      ) : (
        <div className="relative rounded-lg border border-slate-200 bg-white overflow-hidden aspect-video max-h-32">
          {productImagePreviewUrl && (
            <img src={productImagePreviewUrl} alt="" className="w-full h-full object-contain" />
          )}
          <div className="absolute top-2 right-2 flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-600 bg-white/95 px-2 py-0.5 rounded truncate max-w-[120px]">
              {productImageFile.name}
            </span>
            <button
              type="button"
              onClick={onClear}
              className="p-1.5 rounded-lg bg-white/95 text-slate-600 hover:bg-slate-200 transition-colors"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

const CalculatorProductSection = memo(function CalculatorProductSection({
  productName,
  setProductName,
  costInput,
  setCostInput,
  shippingInput,
  setShippingInput,
  margin,
  setMargin,
  marginMode,
  setMarginMode,
  pegCurrency,
}: {
  productName: string;
  setProductName: (s: string) => void;
  costInput: string;
  setCostInput: (s: string) => void;
  shippingInput: string;
  setShippingInput: (s: string) => void;
  margin: string;
  setMargin: (s: string) => void;
  marginMode: "on_cost" | "on_price";
  setMarginMode: (m: "on_cost" | "on_price") => void;
  pegCurrency: CurrencyCode;
}) {
  const handleCostChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^\d*\.?\d*$/.test(v)) setCostInput(v);
  }, [setCostInput]);
  const handleShippingChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^\d*\.?\d*$/.test(v)) setShippingInput(v);
  }, [setShippingInput]);
  const handleMarginChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^-?\d*\.?\d*$/.test(v)) setMargin(v);
  }, [setMargin]);
  return (
    <>
      <div className="space-y-1.5">
        <Label className="text-[9px] font-black uppercase text-slate-400">Item Name</Label>
        <Input
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="h-10 font-bold"
          placeholder="e.g. iPhone 15 Pro"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">
              Item Cost ({CURRENCY_SYMBOLS[pegCurrency]})
            </Label>
            <InfoPopover ariaLabel="What is item cost" title="Item Cost" id="item-cost-desc" iconSize="sm">
              What you pay to source or replace the item. Replacement cost = item cost + shipping.
            </InfoPopover>
          </div>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            value={costInput}
            onChange={handleCostChange}
            aria-describedby="item-cost-desc"
            className="h-10 font-bold"
            placeholder="e.g. 1199"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">
              Shipping / Delivery ({CURRENCY_SYMBOLS[pegCurrency]})
            </Label>
            <InfoPopover ariaLabel="What is shipping fee" title="Shipping / Delivery" id="shipping-desc" iconSize="sm">
              Delivery or shipping cost in same currency. Added to item cost for replacement cost.
            </InfoPopover>
          </div>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            value={shippingInput}
            onChange={handleShippingChange}
            aria-describedby="shipping-desc"
            className="h-10 font-bold"
            placeholder="0"
          />
        </div>
      </div>

      <div className="space-y-3 pt-2 sm:pt-4 sm:border-t sm:border-slate-100">
        <div className="flex items-center gap-1.5">
          <Label className="text-[9px] font-black uppercase text-slate-400">Profit Margin %</Label>
            <InfoPopover ariaLabel="What is profit margin" title="How your profit is calculated" id="profit-margin-desc" iconSize="sm" contentClassName="max-w-[280px]">
              <strong>On cost</strong>: Add X% of cost price as profit. ₦100 cost + 15% → ₦15 profit, ₦115 price. <strong>On price</strong>: X% of the final price is your profit. ₦115 price with 15% margin → ₦17.25 profit.
            </InfoPopover>
          </div>
          <div className="flex gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2">
            <button
              type="button"
              onClick={() => setMarginMode("on_cost")}
              className={cn(
                "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold text-left transition-colors",
                marginMode === "on_cost" ? "bg-white shadow-sm text-slate-900 border border-slate-200" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              <span className="block font-bold">On cost</span>
              <span className="text-[9px] text-slate-500 font-normal">Add X% of cost price as profit</span>
            </button>
            <button
              type="button"
              onClick={() => setMarginMode("on_price")}
              className={cn(
                "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold text-left transition-colors",
                marginMode === "on_price" ? "bg-white shadow-sm text-slate-900 border border-slate-200" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              <span className="block font-bold">On price</span>
              <span className="text-[9px] text-slate-500 font-normal">X% of final price is your profit</span>
            </button>
          </div>
          <Input
            type="number"
            inputMode="decimal"
            min={marginMode === "on_price" ? -100 : -100}
            max={marginMode === "on_price" ? 99.99 : 200}
            value={margin}
            onChange={handleMarginChange}
            aria-describedby="profit-margin-desc"
            className="h-10 font-bold"
            placeholder={marginMode === "on_cost" ? "e.g. 15" : "e.g. 13"}
          />
      </div>
    </>
  );
});

const CalculatorValiditySection = memo(function CalculatorValiditySection({
  validityDuration,
  setValidityDuration,
  durationMax,
  onUpgradeTrigger,
}: {
  validityDuration: string;
  setValidityDuration: (s: string) => void;
  durationMax: number;
  onUpgradeTrigger?: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center gap-2">
        <div className="flex items-center gap-1.5">
          <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
            Lock Duration
          </Label>
          <InfoPopover ariaLabel="What is lock duration" title="Lock Duration" id="lock-duration-desc" iconSize="sm" contentClassName="max-w-[280px]">
            Buyer must complete payment within this many minutes after agreeing to pay. Manual: +24h to upload proof after the window. Upgrade for longer windows.
          </InfoPopover>
        </div>
        {durationMax < 60 && (
          <span
            className="text-[9px] font-bold text-orange-500 cursor-pointer hover:underline flex items-center gap-1 shrink-0"
            onClick={onUpgradeTrigger}
          >
            <Crown className="w-3 h-3" /> Extend
          </span>
        )}
      </div>
      <Select value={validityDuration} onValueChange={setValidityDuration}>
        <SelectTrigger aria-describedby="lock-duration-desc" className="h-10 rounded-lg font-bold bg-white border-slate-200 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="10">10 min (Free)</SelectItem>
          {durationMax >= 20 && <SelectItem value="20">20 min (Starter)</SelectItem>}
          {durationMax >= 45 && <SelectItem value="45">45 min (Growth)</SelectItem>}
          {durationMax >= 60 && <SelectItem value="60">60 min (Business)</SelectItem>}
        </SelectContent>
      </Select>
    </div>
  );
});

interface CalculatorProps {
  merchantTier?: SubscriptionTier;
  onUpgradeTrigger?: () => void;
  onSessionExpired?: () => void;
  customLogo?: string | null;
  customColor?: string;
  businessName?: string | null;
  hasBankDetails?: boolean;
  paystackConfigured?: boolean;
  currentBank?: {
    bank_name?: string | null;
    bank_account_number?: string | null;
    bank_account_name?: string | null;
  };
  onBankDetailsSaved?: () => void;
  onOpenSettings?: () => void;
  /** Dev only: override pctChange so the rate-change badge can be previewed (e.g. +0.02 or -0.01). */
  devPctChangeOverride?: number | null;
  /** Dev only: show inline controls next to the FX rate to preview the rate-change badge. */
  showDevPctChangeControls?: boolean;
}

export function Calculator({
  merchantTier = "free",
  onUpgradeTrigger,
  onSessionExpired,
  customLogo = null,
  customColor = "#ea580c",
  businessName = null,
  hasBankDetails = true,
  paystackConfigured = false,
  currentBank = {},
  onBankDetailsSaved,
  onOpenSettings,
  devPctChangeOverride,
  showDevPctChangeControls = false,
}: CalculatorProps) {
  const tierConfig = PRICING_TIERS[merchantTier];

  const [mounted, setMounted] = useState(false);
  const [oracle, setOracle] = useState<{
    rate: number;
    status: OracleStatus;
    bufferBps: number;
    lastFetch: Date | null;
  }>({ rate: 0, status: "LOADING", bufferBps: 150, lastFetch: null });

  const [pegCurrency, setPegCurrency] = useState<CurrencyCode>(
    tierConfig.paymentMethod === "manual" ? "NGN" : "USD",
  );
  const [uiMode, setUiMode] = useState<"protected" | "manual">(
    tierConfig.paymentMethod === "manual" ? "manual" : "protected",
  );
  const [productName, setProductName] = useState("");
  const [costInput, setCostInput] = useState("");
  const [shippingInput, setShippingInput] = useState("");
  const [marginMode, setMarginMode] = useState<"on_cost" | "on_price">("on_cost");
  const [margin, setMargin] = useState("15");
  const [validityDuration, setValidityDuration] = useState(
    tierConfig.durationMax.toString(),
  );

  const [manualRate, setManualRate] = useState<string>("");
  const [includeVat, setIncludeVat] = useState(false);
  const [useBrandedTag, setUseBrandedTag] = useState(false); // Default to PegTag branding
  const [priceNegotiable, setPriceNegotiable] = useState(false); // Default: non-negotiable (buyers cannot request different price)
  const [advancedOpen, setAdvancedOpen] = useState(false); // Phase 4: collapsible Advanced section
  const [bulkPricingEnabled, setBulkPricingEnabled] = useState(false); // B2B: quantity tiers
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [productImagePreviewUrl, setProductImagePreviewUrl] = useState<string | null>(null);
  const [generatedTag, setGeneratedTag] = useState<PegTagData | null>(null);
  const [finalPriceOverride, setFinalPriceOverride] = useState<number | null>(null);
  const [finalPriceInput, setFinalPriceInput] = useState("");
  const [isEditingFinalPrice, setIsEditingFinalPrice] = useState(false);

  const effectiveRate = useMemo(() => {
    if (uiMode === "protected") return oracle.rate;
    if (pegCurrency === "NGN") return 1;
    return parseFloat(manualRate) || oracle.rate;
  }, [uiMode, pegCurrency, manualRate, oracle.rate]);
  const [pctChange, setPctChange] = useState<number | null>(null);
  const [devPctOverride, setDevPctOverride] = useState<number | null>(null);
  const effectivePctChange = showDevPctChangeControls
    ? devPctOverride
    : devPctChangeOverride !== undefined
      ? devPctChangeOverride
      : pctChange;
  const prevRateRef = useRef<number>(0);
  const hasShownFxFallbackToastRef = useRef(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [confirmedPaymentMode, setConfirmedPaymentMode] = useState<"protected" | "manual" | null>(null);
  const [showBankDetailsRequired, setShowBankDetailsRequired] = useState(false);
  /** When user chooses manual but has no bank details, we show the dialog and create the tag after they save. */
  const [pendingCreateAfterBankDetails, setPendingCreateAfterBankDetails] = useState<{
    productName: string;
    costInput: number;
    margin: number;
    marginMode: "on_cost" | "on_price";
    validityMinutes: number;
    uiMode: "protected" | "manual";
    currentRate: number;
    pegCurrency: CurrencyCode;
    riskScore: number;
    includeVat: boolean;
    useBrandedTag: boolean;
    priceNegotiable: boolean;
    productImagePath?: string | null;
    quantityTiers?: Array<{ min_qty: number; max_qty: number | null; unit_price_peg: number }>;
  } | null>(null);

  // 🔒 SECURITY: Anti-Bot State
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaProblem, setCaptchaProblem] = useState({ q: "", a: 0 });

  const handleProductImageChange = useCallback((file: File | null) => {
    setProductImageFile(file);
    setProductImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  }, []);
  const handleProductImageClear = useCallback(() => {
    setProductImageFile(null);
    setProductImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  // STRICT ENFORCEMENT: Downgrade UI Mode if Tier doesn't support FX Protected (auto-verify)
  useEffect(() => {
    if (tierConfig.paymentMethod === "manual" && uiMode === "protected") {
      setUiMode("manual");
    }
  }, [uiMode, tierConfig]);

  // Default currency by mode: USD for FX Protected, NGN for Unprotected
  const prevUiModeRef = useRef<"protected" | "manual">(uiMode);
  useEffect(() => {
    if (prevUiModeRef.current === "protected" && uiMode === "manual") {
      setPegCurrency("NGN");
    } else if (prevUiModeRef.current === "manual" && uiMode === "protected") {
      setPegCurrency("USD");
    }
    prevUiModeRef.current = uiMode;
  }, [uiMode]);

  const fetchOracle = useCallback(
    (signal?: AbortSignal) => {
      const hasPriorRate = oracle.rate > 0;
      fetch(`/api/oracle?currency=${pegCurrency}`, signal ? { signal } : {})
        .then(async (res) => {
          const contentType = res.headers.get("content-type") || "";
          if (!contentType.includes("application/json")) {
            throw new Error(`Unexpected oracle response type: ${contentType || "unknown"}`);
          }
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data?.error || `Oracle request failed (${res.status})`);
          }
          return data;
        })
        .then((data) => {
          if (data.error) {
            setOracle((prev) => ({
              ...prev,
              rate: prev.rate || 1680,
              status: "FALLBACK",
              bufferBps: 150,
              lastFetch: prev.lastFetch,
            }));
            if (!hasPriorRate && !hasShownFxFallbackToastRef.current) {
              toast.error("FX rate unavailable. Using fallback.");
              hasShownFxFallbackToastRef.current = true;
            }
            return;
          }
          const newRate = data.rate ?? 1680;
          const now = new Date();
          if (prevRateRef.current > 0) {
            const change =
              ((newRate - prevRateRef.current) / prevRateRef.current) * 100;
            setPctChange(change);
          }
          prevRateRef.current = newRate;
          setOracle({
            rate: newRate,
            status: data.status || "LIVE",
            bufferBps: data.bufferBps ?? 150,
            lastFetch: now,
          });
          // Reset once we have a non-fallback response so future outages can alert once again.
          if ((data.status || "LIVE") !== "FALLBACK") {
            hasShownFxFallbackToastRef.current = false;
          }
        })
        .catch((err) => {
          if (err?.name === "AbortError") return;
          setOracle((prev) => ({
            ...prev,
            rate: prev.rate || 1680,
            status: prev.rate > 0 ? "STALE" : "FALLBACK",
            bufferBps: 150,
            lastFetch: prev.lastFetch,
          }));
          if (!hasPriorRate && !hasShownFxFallbackToastRef.current) {
            toast.error("FX rate temporarily unavailable. Using fallback.");
            hasShownFxFallbackToastRef.current = true;
          }
        });
    },
    [pegCurrency, oracle.rate],
  );

  useEffect(() => {
    if (!mounted) return;
    const ac = new AbortController();
    fetchOracle(ac.signal);
    return () => ac.abort();
  }, [mounted, fetchOracle]);

  // Reset % change when currency changes (avoid cross-currency comparison)
  useEffect(() => {
    prevRateRef.current = 0;
    setPctChange(null);
  }, [pegCurrency]);

  // Poll oracle every 60s for live rate and % change updates
  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(fetchOracle, 60 * 1000);
    return () => clearInterval(interval);
  }, [mounted, fetchOracle]);

  // Sync manualRate with oracle when oracle loads and manualRate is empty (manual mode, non-NGN)
  useEffect(() => {
    if (uiMode === "manual" && pegCurrency !== "NGN" && oracle.rate > 0 && !manualRate) {
      setManualRate(String(Math.round(oracle.rate)));
    }
  }, [oracle.rate, uiMode, manualRate, pegCurrency]);

  const totalCost = useMemo(() => (parseFloat(costInput) || 0) + (parseFloat(shippingInput) || 0), [costInput, shippingInput]);

  const computedFinalPrice = useMemo(() => {
    const marginVal = parseFloat(margin);
    if (totalCost === 0 || Number.isNaN(marginVal))
      return 0;
    if (marginMode === "on_price" && marginVal >= 100) return 0;
    return computeFinalPrice(
      totalCost,
      marginVal,
      effectiveRate,
      uiMode === "protected",
      includeVat,
      marginMode,
    );
  }, [totalCost, margin, effectiveRate, uiMode, includeVat, marginMode]);

  const isPaystackPriceDisplay =
    (tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && uiMode === "protected";
  const displayPriceBeforeOverride = useMemo(
    () =>
      isPaystackPriceDisplay && computedFinalPrice > 0
        ? getPaystackChargeAmount(computedFinalPrice).amountToCharge
        : computedFinalPrice,
    [isPaystackPriceDisplay, computedFinalPrice],
  );

  const basePrice = finalPriceOverride ?? displayPriceBeforeOverride;

  // Snapshot of recommended safe price when user had no override (so "Below/Above safe price" doesn't flip after they edit)
  const recommendedPriceRef = useRef(0);
  useEffect(() => {
    if (finalPriceOverride == null && displayPriceBeforeOverride > 0) {
      recommendedPriceRef.current = displayPriceBeforeOverride;
    }
  }, [finalPriceOverride, displayPriceBeforeOverride]);
  const recommendedPrice = finalPriceOverride == null ? displayPriceBeforeOverride : recommendedPriceRef.current;

  const setMarginAndClearOverride = useCallback(
    (v: string) => {
      setMargin(v);
      setFinalPriceOverride(null);
    },
    [setMargin],
  );

  const setCostInputAndClearOverride = useCallback(
    (v: string) => {
      setCostInput(v);
      setFinalPriceOverride(null);
    },
    [],
  );

  const setShippingInputAndClearOverride = useCallback(
    (v: string) => {
      setShippingInput(v);
      setFinalPriceOverride(null);
    },
    [],
  );

  const handleFinalPriceFocus = useCallback(() => {
    setIsEditingFinalPrice(true);
    setFinalPriceInput(basePrice > 0 ? formatNaira(basePrice) : "");
  }, [basePrice]);

  const updateMarginFromFinalPrice = useCallback(
    (raw: string) => {
      const parsed = parseInt(raw.replace(/[^\d]/g, ""), 10);
      if (raw === "" || Number.isNaN(parsed) || parsed <= 0) {
        setFinalPriceOverride(null);
        return;
      }
      const rounded = Math.max(0, Math.ceil(parsed / 100) * 100);
      setFinalPriceOverride(rounded);
      if (totalCost > 0 && effectiveRate > 0) {
        const effectiveTagPrice =
          isPaystackPriceDisplay ? getMerchantReceivesFromCharge(rounded) : rounded;
        const newMargin = computeMarginFromFinalPrice(
          effectiveTagPrice,
          totalCost,
          effectiveRate,
          uiMode === "protected",
          includeVat,
          marginMode,
        );
        setMargin(String(Math.round(newMargin * 100) / 100));
      }
    },
    [totalCost, effectiveRate, uiMode, includeVat, marginMode, isPaystackPriceDisplay],
  );

  const handleFinalPriceChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value.replace(/[^\d]/g, "");
      const formatted = v ? formatNaira(parseInt(v, 10)) : "";
      setFinalPriceInput(formatted);
      updateMarginFromFinalPrice(v);
    },
    [updateMarginFromFinalPrice],
  );

  const handleFinalPriceBlur = useCallback(() => {
    setIsEditingFinalPrice(false);
    const raw = finalPriceInput.replace(/[^\d]/g, "");
    if (raw === "" || parseInt(raw, 10) <= 0) {
      setFinalPriceOverride(null);
      setFinalPriceInput("");
      return;
    }
    updateMarginFromFinalPrice(raw);
    setFinalPriceInput("");
  }, [finalPriceInput, updateMarginFromFinalPrice]);

  useEffect(() => {
    if (finalPriceOverride != null && effectiveRate > 0 && totalCost > 0) {
      const newMargin = computeMarginFromFinalPrice(
        finalPriceOverride,
        totalCost,
        effectiveRate,
        uiMode === "protected",
        includeVat,
        marginMode,
      );
      setMargin(String(Math.round(newMargin * 100) / 100));
    }
  }, [finalPriceOverride, totalCost, effectiveRate, uiMode, includeVat, marginMode]);

  // --- BLUEPRINT COMPLIANCE: RISK & CAPTCHA ---
  const initCaptcha = useCallback(() => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    setCaptchaProblem({ q: `${num1} + ${num2}`, a: num1 + num2 });
    setShowCaptcha(true);
    setCaptchaAnswer("");
  }, []);

  const getRateForMode = useCallback((mode: "protected" | "manual") => {
    if (mode === "protected") return oracle.rate;
    if (pegCurrency === "NGN") return 1;
    return parseFloat(manualRate) || oracle.rate;
  }, [pegCurrency, manualRate, oracle.rate]);

  const handleGenerate = useCallback(
    async (paymentModeOverride?: "protected" | "manual", paymentMethodOverride?: "PAYSTACK" | "MANUAL") => {
    // FX mode: when payment is Manual transfer we use current toggle (protected or unprotected); when Paystack we use protected.
    const modeForCreate =
      paymentMethodOverride === "PAYSTACK"
        ? "protected"
        : paymentMethodOverride === "MANUAL"
          ? (paymentModeOverride ?? uiMode)
          : paymentModeOverride ?? confirmedPaymentMode ?? uiMode;
    const rateForCreate = getRateForMode(modeForCreate);
    const costVal = parseFloat(costInput) || 0;
    const shippingVal = parseFloat(shippingInput) || 0;
    const totalCostVal = costVal + shippingVal;
    const marginVal = parseFloat(margin);
    if (!productName || totalCostVal <= 0)
      return toast.error("Add product name and at least item cost or shipping.");
    if (costVal < 0 || shippingVal < 0)
      return toast.error("Cost and shipping cannot be negative.");
    const marginMax = marginMode === "on_price" ? 99.99 : 100;
    if (Number.isNaN(marginVal) || marginVal < 0 || marginVal > marginMax)
      return toast.error(marginMode === "on_price"
        ? "Margin on price must be 0–99%. Increase price to meet your target margin."
        : "Profit margin must be 0–100% to create a tag. Increase price to meet your target margin.");

    // 1. Calculate Risk (Bot detection + high value)
    let riskScore = 10;
    if (typeof navigator !== "undefined" && navigator.webdriver) riskScore += 50;
    if (totalCostVal > 5000000) riskScore += 30;

    // 2. Blueprint Rule: "Silently add Challenge if Risk is High"
    if (riskScore > 30 && !showCaptcha) {
      toast.info("Security Check Required");
      initCaptcha();
      return; // Stop here, wait for Captcha
    }

    // 3. Verify Captcha if active
    if (showCaptcha) {
      if (parseInt(captchaAnswer) !== captchaProblem.a) {
        toast.error("Incorrect answer. Please try again.");
        initCaptcha(); // Reset problem
        return;
      }
    }

    if (rateForCreate <= 0) {
      return toast.error("Exchange rate is loading or invalid. Please wait or enter a rate.");
    }

    const validityMins = parseInt(validityDuration, 10) || tierConfig.durationMax;
    const clampedValidity = Math.min(
      Math.max(validityMins, 10),
      tierConfig.durationMax,
    );

    setIsGenerating(true);
    let productImagePath: string | null = null;
    try {
      if (productImageFile) {
        if (productImageFile.size > PRODUCT_IMAGE_MAX_MB * 1024 * 1024) {
          toast.error(`Image must be under ${PRODUCT_IMAGE_MAX_MB}MB.`);
          setIsGenerating(false);
          return;
        }
        const formData = new FormData();
        formData.append("file", productImageFile);
        const uploadResult = await uploadProductImageAction(formData);
        if (!uploadResult.success) {
          toast.error(uploadResult.message);
          setIsGenerating(false);
          return;
        }
        productImagePath = uploadResult.path;
      }
    } catch {
      toast.error("Image upload failed. Try again or create without an image.");
      setIsGenerating(false);
      return;
    }

    const resolvedPaymentMethod =
      paymentMethodOverride ??
      (modeForCreate === "protected" && (tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api")
        ? "PAYSTACK"
        : "MANUAL");
    const rate = rateForCreate as number;
    const merchantReceives = (tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && modeForCreate === "protected"
      ? getMerchantReceivesFromCharge(basePrice)
      : basePrice;
    const multProtected = modeForCreate === "protected" ? 1.015 : 1;
    const multVat = includeVat ? 1.075 : 1;
    const unitPegFromPrice = merchantReceives / (Math.max(rate, 0.001) * multProtected * multVat);
    const quantityTiersForCreate = tierConfig.hasB2B && bulkPricingEnabled && basePrice > 0 && rate > 0
      ? [
          { min_qty: 1, max_qty: 9, unit_price_peg: unitPegFromPrice },
          { min_qty: 10, max_qty: null as number | null, unit_price_peg: unitPegFromPrice * 0.95 },
        ]
      : undefined;

    const createParams = {
      productName,
      costInput: totalCostVal,
      margin: parseFloat(margin),
      marginMode,
      validityMinutes: clampedValidity,
      uiMode: modeForCreate,
      ...(paymentMethodOverride !== undefined && { paymentMethod: paymentMethodOverride }),
      currentRate: rate,
      pegCurrency,
      riskScore,
      includeVat,
      useBrandedTag: canChooseBranding(merchantTier) ? useBrandedTag : false,
      priceNegotiable,
      ...(productImagePath != null && { productImagePath }),
      ...(quantityTiersForCreate && { quantityTiers: quantityTiersForCreate }),
    };

    // Paystack selected but not configured: tell user to configure in Settings; do not create tag.
    if (resolvedPaymentMethod === "PAYSTACK" && !paystackConfigured) {
      toast.error("Configure Paystack in Settings to create Paystack tags.");
      onOpenSettings?.();
      setIsGenerating(false);
      return;
    }

    // Manual transfer requires bank details. If missing, show dialog; after save we create the tag and save details for future.
    if (!hasBankDetails && resolvedPaymentMethod === "MANUAL") {
      toast.info("Add your bank account to create this manual tag. It will be saved for future tags too.");
      setPendingCreateAfterBankDetails(createParams);
      setShowBankDetailsRequired(true);
      setIsGenerating(false);
      return;
    }

    // Other flows (e.g. protected without bank) still prompt to add bank details but don't auto-create after save
    if (!hasBankDetails) {
      toast.info("Add your bank account to create tags.");
      setShowBankDetailsRequired(true);
      setIsGenerating(false);
      return;
    }

    try {
      const result = await createPegTagAction(createParams);

      if (!result.success) {
        if (result.limitReached) {
          toast.error("Lock limit reached. Upgrade to continue.");
          onUpgradeTrigger?.();
        } else if (result.message === "Session expired. Please sign in again.") {
          toast.error("Session expired. Please sign in again.");
          onSessionExpired?.();
        } else {
          toast.error(result.message);
        }
      } else if (result.tag) {
        setGeneratedTag(result.tag);
        setConfirmedPaymentMode(null);
        toast.success("Tag Generated & Ledger Updated");
        setShowCaptcha(false); // Reset state
      }
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }, [
    productName,
    costInput,
    shippingInput,
    margin,
    marginMode,
    validityDuration,
    tierConfig,
    pegCurrency,
    includeVat,
    useBrandedTag,
    bulkPricingEnabled,
    basePrice,
    merchantTier,
    showCaptcha,
    captchaAnswer,
    captchaProblem,
    confirmedPaymentMode,
    uiMode,
    getRateForMode,
    onUpgradeTrigger,
    onOpenSettings,
    initCaptcha,
    hasBankDetails,
    paystackConfigured,
    productImageFile,
  ]);

  if (generatedTag) {
    return (
      <div id="pegtag-result" className="space-y-4 animate-in zoom-in-95">
        <PegTagCard
          tag={generatedTag}
          merchantTier={merchantTier}
          customLogo={customLogo}
          customColor={customColor}
          businessName={businessName}
          useBrandedTag={generatedTag.useBrandedTag}
        />
        <div className="flex flex-col gap-3">
          <div className="flex gap-2 items-center">
            <Button
              onClick={() =>
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(`*${generatedTag.productName}*\nPrice: ${formatNaira(generatedTag.finalPrice)}\nVerify: ${window.location.origin}/verify/${generatedTag.id}`)}`,
                  "_blank",
                )
              }
              className="flex-1 h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl shadow-lg shadow-green-100"
            >
              <MessageCircle className="mr-2 h-5 w-5 shrink-0" /> WhatsApp
            </Button>
            <DownloadReceiptButton
              elementId="tag-receipt"
              filename={`PegTag-${generatedTag.id}`}
              receiptPayload={{
                tag: generatedTag,
                merchantTier,
                customLogo,
                customColor,
                businessName,
                useBrandedTag: generatedTag.useBrandedTag,
              }}
            />
            {(merchantTier === "starter" || merchantTier === "growth") && (
              <AddTagToImageButton
                elementId="tag-receipt"
                filename={`PegTag-${generatedTag.id}`}
                compact
                lockId={generatedTag.id}
              />
            )}
          </div>
          <Button
            variant="ghost"
            onClick={() => setGeneratedTag(null)}
            className="h-10 text-sm"
          >
            Create Another Tag
          </Button>
        </div>
      </div>
    );
  }

  if (!mounted)
    return (
      <div className="space-y-4" aria-live="polite" aria-busy="true">
        <div className="h-[400px] bg-slate-50 animate-pulse rounded-3xl" />
        <p className="text-xs text-slate-400 text-center sr-only">Loading calculator</p>
      </div>
    );

  return (
    <div className="space-y-4 relative" aria-busy={isGenerating} aria-live="polite">
      <BankDetailsDialog
        isOpen={showBankDetailsRequired}
        onClose={() => {
          setShowBankDetailsRequired(false);
          setPendingCreateAfterBankDetails(null);
        }}
        currentBank={currentBank}
        onSuccess={async () => {
          if (pendingCreateAfterBankDetails) {
            setIsGenerating(true);
            try {
              const result = await createPegTagAction(pendingCreateAfterBankDetails);
              if (result.success && result.tag) {
                setGeneratedTag(result.tag);
                setConfirmedPaymentMode(null);
                toast.success("Tag created. Bank details saved for future tags.");
              } else if (!result.success) {
                if (result.limitReached) {
                  toast.error("Lock limit reached. Upgrade to continue.");
                  onUpgradeTrigger?.();
                } else if (result.message === "Session expired. Please sign in again.") {
                  toast.error("Session expired. Please sign in again.");
                  onSessionExpired?.();
                } else {
                  toast.error(result.message ?? "Could not create tag.");
                }
              }
            } catch {
              toast.error("Something went wrong. Please try again.");
            } finally {
              setPendingCreateAfterBankDetails(null);
              setShowBankDetailsRequired(false);
              setIsGenerating(false);
            }
            onBankDetailsSaved?.();
          } else {
            setShowBankDetailsRequired(false);
            onBankDetailsSaved?.();
          }
        }}
      />

      {/* CAPTCHA OVERLAY (Blueprint Requirement) */}
      {showCaptcha && (
        <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center rounded-2xl animate-in fade-in p-6 text-center border-2 border-orange-100">
          <ShieldAlert className="w-10 h-10 text-orange-600 mb-3" />
          <h3 className="text-lg font-black text-slate-900 uppercase">
            Security Check
          </h3>
          <p className="text-xs font-medium text-slate-500 mb-4">
            High value transaction detected. Please verify you are human.
          </p>

          <div className="bg-slate-100 p-3 rounded-xl mb-4">
            <p className="text-xl font-mono font-black text-slate-900 tracking-widest">
              {captchaProblem.q} = ?
            </p>
          </div>

          <Input
            type="number"
            inputMode="numeric"
            autoFocus
            value={captchaAnswer}
            onChange={(e) => setCaptchaAnswer(e.target.value)}
            className="text-center font-bold text-lg mb-4 h-12"
            placeholder="Answer"
          />

          <Button
            onClick={() => handleGenerate()}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold"
          >
            Create Price Tag
          </Button>
          <Button
            variant="ghost"
            onClick={() => setShowCaptcha(false)}
            className="mt-2 text-xs text-slate-400"
          >
            Cancel
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-2">
          <ModeToggle
            mode={uiMode}
            onChange={(m) => {
              if (m === "protected" && tierConfig.paymentMethod === "manual") {
                toast.info("Upgrade to Starter to accept Paystack payments.");
                return onUpgradeTrigger?.();
              }
              setUiMode(m);
            }}
            showRecommended={tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api"}
            paystackDisabled={tierConfig.paymentMethod === "manual"}
          />
          {tierConfig.paymentMethod === "manual" && (
            <span className="text-[9px] bg-slate-800 text-white px-2 py-1 rounded-full font-bold inline-flex items-center gap-1 shadow-sm">
              <Lock className="h-3 w-3" /> Manual only — Upgrade for Paystack
            </span>
          )}
        </div>
        {(tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && uiMode === "protected" && pegCurrency !== "NGN" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-emerald-800 font-medium leading-relaxed">
              FX Protected keeps you covered when the exchange rate moves against you. It protects your profit margin and replacement cost (so you can restock).
            </p>
          </div>
        )}
        {(tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && uiMode === "manual" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                Unprotected does not keep you covered when the exchange rate moves against you. Your profit margin and replacement cost are at risk (restocking may cost more).
              </p>
              {totalCost > 0 && effectiveRate > 0 && totalCost * effectiveRate >= 500_000 && (
                <p className="text-[11px] text-amber-900 font-semibold leading-relaxed">
                  For high-ticket items (e.g. over ₦500k), FX Protected is especially recommended so the rate is protected and you can accept Paystack.
                </p>
              )}
            </div>
          </div>
        )}
        {tierConfig.paymentMethod === "manual" && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex items-start gap-2">
            <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-700 font-medium leading-relaxed">
              Manual transfer only on Free. You approve each proof in Dispute Center after verifying funds in your account. Upgrade to Starter for Paystack — instant verification.
            </p>
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest">Core</h2>
        <CalculatorFXSection
          pegCurrency={pegCurrency}
          setPegCurrency={setPegCurrency}
          uiMode={uiMode}
          oracle={oracle}
          lastFetch={oracle.lastFetch}
          manualRate={manualRate}
          setManualRate={setManualRate}
        />

        {effectivePctChange != null &&
          Math.abs(effectivePctChange) >= VOLATILITY_THRESHOLD_PCT &&
          totalCost > 0 &&
          effectiveRate > 0 &&
          pegCurrency !== "NGN" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-amber-800">
                <p className="font-semibold">Rate moved {effectivePctChange > 0 ? "+" : ""}{effectivePctChange.toFixed(1)}%</p>
                <p className="mt-0.5 text-amber-700">
                  Replacement cost is now {formatNaira(totalCost * effectiveRate)} NGN. Safe price is {formatNaira(displayPriceBeforeOverride)} NGN. Consider updating.
                </p>
              </div>
            </div>
          )}

        <CalculatorProductSection
          productName={productName}
          setProductName={setProductName}
          costInput={costInput}
          setCostInput={setCostInputAndClearOverride}
          shippingInput={shippingInput}
          setShippingInput={setShippingInputAndClearOverride}
          margin={margin}
          setMargin={setMarginAndClearOverride}
          marginMode={marginMode}
          setMarginMode={setMarginMode}
          pegCurrency={pegCurrency}
        />

        {/* Phase 4: Advanced — collapsible (VAT, branding, negotiable, product image) */}
        <div className="border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => setAdvancedOpen(!advancedOpen)}
            className="flex w-full items-center justify-between gap-2 text-left rounded-lg hover:bg-slate-50/80 py-2 -mx-1 px-1 transition-colors"
          >
            <div>
              <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest">Advanced</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 font-medium">VAT · Branding · Negotiable{tierConfig.hasB2B ? " · Bulk" : ""} · Product image</p>
            </div>
            {advancedOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>
          {advancedOpen && (
            <div className="mt-4 space-y-4">
              <CalculatorProductImageSection
                productImageFile={productImageFile}
                productImagePreviewUrl={productImagePreviewUrl}
                onFileChange={handleProductImageChange}
                onClear={handleProductImageClear}
              />

              <CalculatorVatSection includeVat={includeVat} setIncludeVat={setIncludeVat} />

              <CalculatorBrandingSection
                useBrandedTag={useBrandedTag}
                setUseBrandedTag={setUseBrandedTag}
                merchantTier={merchantTier}
                hasBranding={!!(customLogo || businessName?.trim())}
              />

              <CalculatorPriceNegotiableSection
                priceNegotiable={priceNegotiable}
                setPriceNegotiable={setPriceNegotiable}
              />

              {tierConfig.hasB2B && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div>
                    <Label htmlFor="bulk-toggle" className="text-xs font-bold text-slate-700">Bulk / wholesale pricing</Label>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Buyer selects quantity; 1–9 at retail, 10+ at 5% off. Growth only.
                    </p>
                  </div>
                  <Switch id="bulk-toggle" checked={bulkPricingEnabled} onCheckedChange={setBulkPricingEnabled} />
                </div>
              )}
            </div>
          )}
        </div>

        {totalCost > 0 && effectiveRate > 0 && (
          <p className="text-[10px] text-slate-500">
            It will cost you <span className="text-sm font-bold text-slate-700">{formatNaira(pegCurrency === "NGN" ? totalCost : totalCost * getEffectiveRate(effectiveRate, uiMode === "protected"))}</span> to replace this item.
          </p>
        )}
        <CalculatorValiditySection
          validityDuration={validityDuration}
          setValidityDuration={setValidityDuration}
          durationMax={tierConfig.durationMax}
          onUpgradeTrigger={onUpgradeTrigger}
        />

        <div className="pt-4 border-t border-slate-100 py-2 space-y-2">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="space-y-0.5 shrink-0">
              <span className="block text-[10px] font-black text-slate-700 uppercase tracking-widest">
                Your safe price{includeVat ? " (incl. VAT)" : ""}
              </span>
              <p className="text-[10px] text-slate-400 font-normal">
                Recommended selling price — edit to tweak; margin updates live
              </p>
            </div>
            <Input
              type="text"
              inputMode="numeric"
              value={
                isEditingFinalPrice
                  ? finalPriceInput
                  : basePrice > 0
                    ? formatNaira(basePrice)
                    : ""
              }
              onFocus={handleFinalPriceFocus}
              onChange={handleFinalPriceChange}
              onBlur={handleFinalPriceBlur}
              placeholder="—"
              className={cn(
                "h-14 min-h-14 w-full sm:max-w-[14rem] sm:flex-1 p-0 border-0 shadow-none text-center sm:text-right text-2xl sm:text-2xl md:text-3xl font-black tabular-nums leading-none focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent [appearance:textfield] min-w-0",
                finalPriceOverride != null && basePrice > 0 && basePrice < recommendedPrice
                  ? "text-amber-600"
                  : ""
              )}
              style={finalPriceOverride == null || basePrice >= recommendedPrice || basePrice <= 0 ? { color: customColor } : undefined}
            />
          </div>
          {finalPriceOverride != null && basePrice > 0 && (
            <p className="text-[10px] text-slate-500">
              If you sell at {formatNaira(basePrice)}, margin = {parseFloat(margin).toFixed(1)}%
            </p>
          )}
          {finalPriceOverride != null && basePrice > 0 && basePrice < recommendedPrice && (
            <p className="text-[10px] font-medium text-amber-600 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Below safe price. Increase to meet your margin target.
            </p>
          )}
          {finalPriceOverride != null && basePrice > 0 && basePrice > recommendedPrice && (
            <p className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
              Above safe price — you're earning more margin.
            </p>
          )}
          {isPaystackPriceDisplay && basePrice > 0 && (
            <p className="text-[10px] text-slate-500">
              Paystack only: Includes fee (1.5% + ₦100). You receive {formatNaira(getMerchantReceivesFromCharge(basePrice))}.
            </p>
          )}
          {!isPaystackPriceDisplay && basePrice > 0 && (tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && (
            <p className="text-[10px] text-slate-500">
              Manual transfer: No Paystack fee. You receive the full amount shown.
            </p>
          )}
          {totalCost > 0 && basePrice > 0 && effectiveRate > 0 && (
            <p className="text-[10px] text-slate-500">
              Cost (₦): {formatNaira(Math.round(totalCost * getEffectiveRate(effectiveRate, uiMode === "protected")))}
              {" · "}
              Profit (₦): {formatNaira(computeProfitNaira(isPaystackPriceDisplay ? getMerchantReceivesFromCharge(basePrice) : basePrice, totalCost, effectiveRate, uiMode === "protected", marginMode))}
            </p>
          )}
          {totalCost > 0 && (() => {
            const m = parseFloat(margin);
            if (!Number.isNaN(m) && m >= 0 && m < 5) {
              return (
                <p className="text-[10px] text-amber-600 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Low margin (under 5%). Double-check your numbers.
                </p>
              );
            }
            return null;
          })()}
        </div>
      </div>

      <Button
        onClick={() => {
          const costVal = parseFloat(costInput) || 0;
          const shippingVal = parseFloat(shippingInput) || 0;
          const totalCostVal = costVal + shippingVal;
          const marginVal = parseFloat(margin);
          if (!productName || totalCostVal <= 0) return toast.error("Add product name and at least item cost or shipping.");
          if (costVal < 0 || shippingVal < 0) return toast.error("Cost and shipping cannot be negative.");
          const marginMax = marginMode === "on_price" ? 99.99 : 100;
          if (Number.isNaN(marginVal) || marginVal < 0 || marginVal > marginMax) {
            if (marginVal < 0) return toast.error("Price below cost. Increase price to create tag.");
            return toast.error(marginMode === "on_price" ? "Margin on price must be 0–99%." : "Profit margin must be 0–100%.");
          }
          if (effectiveRate <= 0) return toast.error("Waiting for exchange rate. Please try again in a moment.");
          setShowPaymentModal(true);
        }}
        disabled={isGenerating || (totalCost > 0 && !Number.isNaN(parseFloat(margin)) && parseFloat(margin) < 0)}
        aria-busy={isGenerating}
        aria-label={isGenerating ? "Creating price tag..." : "Create Price Tag"}
        className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-black uppercase shadow-lg shadow-orange-500/20"
      >
        {isGenerating ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          "Create Price Tag"
        )}
      </Button>

      {/* Payment method choice modal — shown before creating tag */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-md bg-white rounded-2xl border border-slate-200 p-6" aria-describedby="payment-method-desc">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900" id="payment-method-title">
              How will you get paid?
            </DialogTitle>
          </DialogHeader>
          <p id="payment-method-desc" className="text-sm text-slate-500 mt-1 mb-4">
            Choose how the buyer will pay for this tag.
          </p>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                if (tierConfig.paymentMethod === "manual") {
                  toast.info("Upgrade to Starter to accept Paystack payments.");
                  return onUpgradeTrigger?.();
                }
                setConfirmedPaymentMode("protected");
                setShowPaymentModal(false);
                handleGenerate("protected", "PAYSTACK");
              }}
              disabled={tierConfig.paymentMethod === "manual"}
                  aria-label="Online payment (via Paystack) - buyer pays instantly, one tap to verify"
              className={cn(
                "w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all",
                tierConfig.paymentMethod === "manual"
                  ? "border-slate-100 bg-slate-50 cursor-not-allowed opacity-60"
                  : "border-emerald-200 bg-emerald-50/60 hover:border-emerald-300 hover:bg-emerald-50",
              )}
            >
              <CreditCard className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Paystack</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Buyer pays instantly. One tap to verify. FX Protected. Paystack fee (1.5% + ₦100) is added to the buyer&apos;s amount — you receive the full tag price.
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedPaymentMode("manual");
                setShowPaymentModal(false);
                handleGenerate(uiMode, "MANUAL");
              }}
              aria-label="Manual transfer - buyer pays to your bank and uploads proof"
              className="w-full flex items-start gap-3 p-4 rounded-xl border-2 border-amber-200 bg-amber-50/60 hover:border-amber-300 hover:bg-amber-50 text-left transition-all"
            >
              <SlidersHorizontal className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Manual transfer</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Buyer pays to your bank account and uploads proof. No Paystack fee — you receive the full tag price.
                </p>
              </div>
            </button>
          </div>
          <Button
            variant="ghost"
            onClick={() => setShowPaymentModal(false)}
            className="w-full mt-2"
          >
            Cancel
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
