// src/components/Calculator.tsx
"use client";

import { useState, useEffect, useCallback, useRef, useMemo, memo } from "react";
import { Loader2, Lock, Crown, Tag, ShieldAlert, Info, ShieldCheck, CreditCard, SlidersHorizontal } from "lucide-react";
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
import { type CurrencyCode, type PegTagData, formatNaira } from "@/lib/pegtag";
import { createPegTagAction } from "../app/actions/tags";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogTitle, DialogHeader } from "@/components/ui/dialog";

const SAFETY_BUFFER = 1.015;
const VAT_RATE = 0.075;

function computeFinalPrice(
  cost: number,
  margin: number,
  rate: number,
  isProtected: boolean,
  includeVat: boolean,
): number {
  const effRate = isProtected ? rate * SAFETY_BUFFER : rate;
  const baseCostNaira = cost * effRate;
  let price = baseCostNaira * (1 + margin / 100);
  if (includeVat) price *= 1 + VAT_RATE;
  return Math.ceil(price / 100) * 100;
}

function computeMarginFromFinalPrice(
  finalPrice: number,
  cost: number,
  rate: number,
  isProtected: boolean,
  includeVat: boolean,
): number {
  const effRate = isProtected ? rate * SAFETY_BUFFER : rate;
  const baseCostNaira = cost * effRate;
  const vatMult = includeVat ? 1 + VAT_RATE : 1;
  if (baseCostNaira <= 0) return 0;
  const margin = (finalPrice / (baseCostNaira * vatMult) - 1) * 100;
  return Math.max(0, Math.min(100, margin));
}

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

// --- Sub-components (memoized for performance) ---
const CalculatorFXSection = memo(function CalculatorFXSection({
  pegCurrency,
  setPegCurrency,
  uiMode,
  oracle,
  pctChange,
  manualRate,
  setManualRate,
}: {
  pegCurrency: CurrencyCode;
  setPegCurrency: (c: CurrencyCode) => void;
  uiMode: "protected" | "manual";
  oracle: { rate: number; status: OracleStatus };
  pctChange: number | null;
  manualRate: string;
  setManualRate: (s: string) => void;
}) {
  return (
    <div className={cn("grid gap-3", uiMode === "protected" ? "grid-cols-2" : "grid-cols-1")}>
      <div className="space-y-1.5">
        <Label className="text-[9px] font-black uppercase text-slate-400">Currency</Label>
        <Select value={pegCurrency} onValueChange={(v) => setPegCurrency(v as CurrencyCode)}>
          <SelectTrigger className="h-10 rounded-lg font-bold">
            <SelectValue />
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
        <div
          className={cn(
            "space-y-1.5 rounded-lg p-2 -m-2 transition-all",
            ["LIVE", "LIVE_SINGLE", "LIVE_TRIANGULATED"].includes(oracle.status) &&
              "animate-live-pulse border border-emerald-200/60 bg-emerald-50/30",
          )}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <Label className="text-[9px] font-black uppercase text-slate-400">FX Rate</Label>
            {["LIVE", "LIVE_SINGLE", "LIVE_TRIANGULATED"].includes(oracle.status) && (
              <span
                className="inline-flex items-center gap-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 border border-emerald-300/50"
                title="Live market rate — updated every 2 min"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 animate-ping opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                LIVE
              </span>
            )}
            {pctChange != null && oracle.rate > 0 && (
              <span
                aria-live="polite"
                aria-label={`Rate ${pctChange > 0 ? "increased" : pctChange < 0 ? "decreased" : "unchanged"} by ${Math.abs(pctChange).toFixed(2)}% since last refresh`}
                className={cn(
                  "inline-flex items-center text-[9px] font-bold px-2 py-0.5 rounded-full tabular-nums",
                  pctChange > 0 ? "bg-red-500/15 text-red-600 border border-red-300/50" : pctChange < 0 ? "bg-emerald-500/15 text-emerald-600 border border-emerald-300/50" : "bg-slate-200/50 text-slate-600 border border-slate-200",
                )}
                title={pctChange > 0 ? "Rate increased vs last refresh" : pctChange < 0 ? "Rate decreased vs last refresh" : "No change"}
              >
                {pctChange > 0 ? "+" : ""}{pctChange.toFixed(2)}%
              </span>
            )}
          </div>
          <Input
            type="number"
            inputMode="decimal"
            value={oracle.rate > 0 ? String(Math.round(oracle.rate)) : ""}
            onChange={(e) => setManualRate(e.target.value)}
            disabled
            placeholder={oracle.status === "LOADING" ? "Loading..." : undefined}
            className="h-10 font-bold"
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
}: {
  useBrandedTag: boolean;
  setUseBrandedTag: (v: boolean) => void;
  merchantTier: SubscriptionTier;
}) {
  if (!canChooseBranding(merchantTier)) return null;
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <Label className="text-xs font-bold uppercase text-slate-700">Tag style</Label>
      <div className="flex gap-3">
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
      </div>
      <p className="text-[10px] text-slate-500 font-medium">
        {useBrandedTag ? "Shows your logo and business name" : "Shows PegTag branding"}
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
            VAT (7.5%) applies only if you are registered with FIRS. Under the Finance Act 2019, registration is
            required when your annual taxable turnover reaches ₦25 million or more. If you are below that threshold
            or not registered, you must not charge VAT. Verify your status with FIRS before using this option.
          </p>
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
  margin,
  setMargin,
  pegCurrency,
}: {
  productName: string;
  setProductName: (s: string) => void;
  costInput: string;
  setCostInput: (s: string) => void;
  margin: string;
  setMargin: (s: string) => void;
  pegCurrency: CurrencyCode;
}) {
  const handleCostChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^\d*\.?\d*$/.test(v)) setCostInput(v);
  }, [setCostInput]);
  const handleMarginChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || /^\d*\.?\d*$/.test(v)) setMargin(v);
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
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">
              Replacement Cost ({CURRENCY_SYMBOLS[pegCurrency]})
            </Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="rounded-full p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1"
                  aria-label="What is replacement cost"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent id="replacement-cost-desc" side="top" className="max-w-[220px] text-xs">
                <p className="font-semibold mb-1">Replacement Cost</p>
                <p className="text-slate-600">
                  What it costs you to put that item back on your shelf—what you pay to source or replace it.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            value={costInput}
            onChange={handleCostChange}
            aria-describedby="replacement-cost-desc"
            className="h-10 font-bold"
            placeholder="e.g. 1199"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">Profit Margin %</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="rounded-full p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1"
                  aria-label="What is profit margin"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent id="profit-margin-desc" side="top" className="max-w-[220px] text-xs">
                <p className="font-semibold mb-1">Profit Margin</p>
                <p className="text-slate-600">
                  The percentage you add on top of your replacement cost. e.g. 15% means you earn 15% above what you pay.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            value={margin}
            onChange={handleMarginChange}
            aria-describedby="profit-margin-desc"
            className="h-10 font-bold"
            placeholder="e.g. 15"
          />
        </div>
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
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="rounded-full p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-1"
                aria-label="What is lock duration"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent id="lock-duration-desc" side="top" className="max-w-[280px] text-xs">
              <p className="font-semibold mb-1">Lock Duration</p>
              <p className="text-slate-600">
                Buyer must complete payment within this many minutes after agreeing to pay. Manual: +24h to upload proof after the window. Upgrade for longer windows.
              </p>
            </TooltipContent>
          </Tooltip>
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
  customLogo?: string | null;
  customColor?: string;
  businessName?: string | null;
}

export function Calculator({
  merchantTier = "free",
  onUpgradeTrigger,
  customLogo = null,
  customColor = "#ea580c",
  businessName = null,
}: CalculatorProps) {
  const tierConfig = PRICING_TIERS[merchantTier];

  const [mounted, setMounted] = useState(false);
  const [oracle, setOracle] = useState<{
    rate: number;
    status: OracleStatus;
    bufferBps: number;
  }>({ rate: 0, status: "LOADING", bufferBps: 150 });

  const [pegCurrency, setPegCurrency] = useState<CurrencyCode>(
    tierConfig.paymentMethod === "manual" ? "NGN" : "USD",
  );
  const [uiMode, setUiMode] = useState<"protected" | "manual">(
    tierConfig.paymentMethod === "manual" ? "manual" : "protected",
  );
  const [productName, setProductName] = useState("");
  const [costInput, setCostInput] = useState("");
  const [margin, setMargin] = useState("15");
  const [validityDuration, setValidityDuration] = useState(
    tierConfig.durationMax.toString(),
  );

  const [manualRate, setManualRate] = useState<string>("");
  const [includeVat, setIncludeVat] = useState(false);
  const [useBrandedTag, setUseBrandedTag] = useState(true); // Starter+: branded by default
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
  const prevRateRef = useRef<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [confirmedPaymentMode, setConfirmedPaymentMode] = useState<"protected" | "manual" | null>(null);

  // 🔒 SECURITY: Anti-Bot State
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaProblem, setCaptchaProblem] = useState({ q: "", a: 0 });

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
      fetch(`/api/oracle?currency=${pegCurrency}`, signal ? { signal } : {})
        .then((res) => res.json())
        .then((data) => {
          if (data.error) {
            setOracle((prev) => ({
              ...prev,
              rate: prev.rate || 1680,
              status: "FALLBACK",
              bufferBps: 150,
            }));
            toast.error("FX rate unavailable. Using fallback.");
            return;
          }
          const newRate = data.rate ?? 1680;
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
          });
        })
        .catch((err) => {
          if (err?.name === "AbortError") return;
          setOracle((prev) => ({
            ...prev,
            rate: prev.rate || 1680,
            status: "FALLBACK",
            bufferBps: 150,
          }));
          toast.error("Failed to load FX rate. Using fallback.");
        });
    },
    [pegCurrency],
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

  // Poll oracle every 2 min for real-time % change updates
  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(fetchOracle, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [mounted, fetchOracle]);

  // Sync manualRate with oracle when oracle loads and manualRate is empty (manual mode, non-NGN)
  useEffect(() => {
    if (uiMode === "manual" && pegCurrency !== "NGN" && oracle.rate > 0 && !manualRate) {
      setManualRate(String(Math.round(oracle.rate)));
    }
  }, [oracle.rate, uiMode, manualRate, pegCurrency]);

  const computedFinalPrice = useMemo(() => {
    const costValue = parseFloat(costInput) || 0;
    const marginVal = parseFloat(margin) || 0;
    if (costValue === 0 || marginVal < 0 || marginVal > 100 || Number.isNaN(marginVal))
      return 0;
    return computeFinalPrice(
      costValue,
      marginVal,
      effectiveRate,
      uiMode === "protected",
      includeVat,
    );
  }, [costInput, margin, effectiveRate, uiMode, includeVat]);

  const basePrice = finalPriceOverride ?? computedFinalPrice;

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
    [setCostInput],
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
      const costValue = parseFloat(costInput) || 0;
      if (costValue > 0 && effectiveRate > 0) {
        const newMargin = computeMarginFromFinalPrice(
          rounded,
          costValue,
          effectiveRate,
          uiMode === "protected",
          includeVat,
        );
        setMargin(String(Math.round(newMargin * 100) / 100));
      }
    },
    [costInput, effectiveRate, uiMode, includeVat, setMargin],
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
    if (finalPriceOverride != null && effectiveRate > 0) {
      const costValue = parseFloat(costInput) || 0;
      if (costValue > 0) {
        const newMargin = computeMarginFromFinalPrice(
          finalPriceOverride,
          costValue,
          effectiveRate,
          uiMode === "protected",
          includeVat,
        );
        setMargin(String(Math.round(newMargin * 100) / 100));
      }
    }
  }, [finalPriceOverride, costInput, effectiveRate, uiMode, includeVat]);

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

  const handleGenerate = useCallback(async (paymentModeOverride?: "protected" | "manual") => {
    const modeForCreate = paymentModeOverride ?? confirmedPaymentMode ?? uiMode;
    const rateForCreate = getRateForMode(modeForCreate);
    const costVal = parseFloat(costInput);
    const marginVal = parseFloat(margin);
    if (!productName || costVal <= 0)
      return toast.error("Complete product details");
    if (costVal < 0)
      return toast.error("Replacement cost cannot be negative.");
    if (Number.isNaN(marginVal) || marginVal < 0 || marginVal > 100)
      return toast.error("Profit margin must be between 0 and 100%.");

    // 1. Calculate Risk (Bot detection + high value)
    let riskScore = 10;
    if (typeof navigator !== "undefined" && navigator.webdriver) riskScore += 50;
    if (costVal > 5000000) riskScore += 30;

    // 2. Blueprint Rule: "Silently add Challenge if Risk is High"
    if (riskScore > 30 && !showCaptcha) {
      toast.info("Security Check Required");
      initCaptcha();
      return; // Stop here, wait for Captcha
    }

    // 3. Verify Captcha if active
    if (showCaptcha) {
      if (parseInt(captchaAnswer) !== captchaProblem.a) {
        toast.error("Incorrect Security Answer");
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
    try {
      const result = await createPegTagAction({
        productName,
        costInput: parseFloat(costInput),
        margin: parseFloat(margin),
        validityMinutes: clampedValidity,
        uiMode: modeForCreate,
        currentRate: rateForCreate as number,
        pegCurrency,
        riskScore,
        includeVat,
        useBrandedTag: canChooseBranding(merchantTier) ? useBrandedTag : false,
      });

      if (!result.success) {
        if (result.limitReached) {
          toast.error("Lock limit reached. Upgrade to continue.");
          onUpgradeTrigger?.();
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
      toast.error("System Error");
    } finally {
      setIsGenerating(false);
    }
  }, [
    productName,
    costInput,
    margin,
    validityDuration,
    tierConfig,
    pegCurrency,
    includeVat,
    useBrandedTag,
    merchantTier,
    showCaptcha,
    captchaAnswer,
    captchaProblem,
    confirmedPaymentMode,
    uiMode,
    getRateForMode,
    onUpgradeTrigger,
    initCaptcha,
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
              <MessageCircle className="mr-2 h-5 w-5" /> Share on WhatsApp
            </Button>
            <DownloadReceiptButton
              elementId="tag-receipt"
              filename={`PegTag-${generatedTag.id}`}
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
    return <div className="h-[400px] bg-slate-50 animate-pulse rounded-3xl" />;

  return (
    <div className="space-y-4 relative">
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
        {(tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && uiMode === "protected" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-emerald-800 font-medium leading-relaxed">
              FX Protected locks your replacement cost—what it actually takes to put that item back on your shelf. {pegCurrency === "NGN" ? "Your Naira price is locked as-is." : `We convert your ${pegCurrency} cost to Naira at live rates, so you're never under-covered when the market moves.`} One tap to pay, one scan to verify.
            </p>
          </div>
        )}
        {(tierConfig.paymentMethod === "paystack" || tierConfig.paymentMethod === "api") && uiMode === "manual" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
              Unprotected: you set the FX rate. Your Naira price reflects that rate — it is not protected by live market rates. Use FX Protected for automatic rate locking.
            </p>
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
        <TooltipProvider delayDuration={200}>
        <CalculatorFXSection
          pegCurrency={pegCurrency}
          setPegCurrency={setPegCurrency}
          uiMode={uiMode}
          oracle={oracle}
          pctChange={pctChange}
          manualRate={manualRate}
          setManualRate={setManualRate}
        />

        <CalculatorProductSection
          productName={productName}
          setProductName={setProductName}
          costInput={costInput}
          setCostInput={setCostInputAndClearOverride}
          margin={margin}
          setMargin={setMarginAndClearOverride}
          pegCurrency={pegCurrency}
        />

        <CalculatorVatSection includeVat={includeVat} setIncludeVat={setIncludeVat} />

        <CalculatorBrandingSection
          useBrandedTag={useBrandedTag}
          setUseBrandedTag={setUseBrandedTag}
          merchantTier={merchantTier}
        />

        <CalculatorValiditySection
          validityDuration={validityDuration}
          setValidityDuration={setValidityDuration}
          durationMax={tierConfig.durationMax}
          onUpgradeTrigger={onUpgradeTrigger}
        />
        </TooltipProvider>

        <div className="pt-4 border-t border-slate-100 py-2">
          <div className="flex justify-between items-center gap-4">
            <div className="space-y-0.5 shrink-0">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Est. Final Price{includeVat ? " (incl. VAT)" : ""}
              </span>
              <p className="text-[10px] text-slate-400 font-normal">
                Editable — profit margin recalculates automatically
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
              className="h-14 min-h-14 w-auto min-w-0 flex-1 max-w-[14rem] p-0 border-0 shadow-none text-right text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tabular-nums leading-none focus-visible:ring-0 focus-visible:ring-offset-0 [appearance:textfield]"
            />
          </div>
        </div>
      </div>

      <Button
        onClick={() => {
          const costVal = parseFloat(costInput);
          const marginVal = parseFloat(margin);
          if (!productName || costVal <= 0) return toast.error("Complete product details");
          if (costVal < 0) return toast.error("Replacement cost cannot be negative.");
          if (Number.isNaN(marginVal) || marginVal < 0 || marginVal > 100) return toast.error("Profit margin must be between 0 and 100%.");
          if (effectiveRate <= 0) return toast.error("Exchange rate is loading or invalid. Please wait.");
          setShowPaymentModal(true);
        }}
        disabled={isGenerating}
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
        <DialogContent className="sm:max-w-md bg-white rounded-2xl border border-slate-200 p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              How will you get paid?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Choose how the buyer will pay for this tag. This is used when creating the tag.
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
                handleGenerate();
              }}
              disabled={tierConfig.paymentMethod === "manual"}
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
                  Buyer pays instantly. One tap to verify. FX Protected. We encourage this for faster, smoother transactions.
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedPaymentMode("manual");
                setShowPaymentModal(false);
                handleGenerate();
              }}
              className="w-full flex items-start gap-3 p-4 rounded-xl border-2 border-amber-200 bg-amber-50/60 hover:border-amber-300 hover:bg-amber-50 text-left transition-all"
            >
              <SlidersHorizontal className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Manual transfer</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Buyer pays to your bank account and uploads proof. You confirm payment before fulfilling.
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
