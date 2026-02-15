// src/components/Calculator.tsx
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Loader2, Lock, Crown, ShieldAlert, CheckCircle2, Info, ShieldCheck } from "lucide-react";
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
import { OracleRateDisplay, type OracleStatus } from "./OracleRateDisplay";
import { ModeToggle } from "./ModeToggle";
import { PegTagCard } from "./PegTagCard";
import { DownloadReceiptButton } from "./DownloadReceiptButton";
import { type CurrencyCode, type PegTagData, formatNaira } from "@/lib/pegtag";
import { createPegTagAction } from "../app/actions/tags";
import { consultOracleAction } from "../app/actions/oracle";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import { Switch } from "@/components/ui/switch";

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
  const [generatedTag, setGeneratedTag] = useState<PegTagData | null>(null);
  const [pctChange, setPctChange] = useState<number | null>(null);
  const prevRateRef = useRef<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [basePrice, setBasePrice] = useState(0);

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
    (force = false) => {
      fetch(`/api/oracle?currency=${pegCurrency}`)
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
        .catch(() => {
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
    if (mounted) fetchOracle();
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

  useEffect(() => {
    const costValue = parseFloat(costInput) || 0;
    const effectiveRate =
      uiMode === "protected"
        ? oracle.rate
        : pegCurrency === "NGN"
          ? 1
          : parseFloat(manualRate) || oracle.rate;
    if (costValue === 0) return setBasePrice(0);

    const timer = setTimeout(async () => {
      const response = await consultOracleAction(
        costValue,
        parseFloat(margin) || 0,
        effectiveRate,
        uiMode,
        includeVat,
      );
      if (response.success) setBasePrice(response.price);
    }, 500);
    return () => clearTimeout(timer);
  }, [costInput, margin, manualRate, uiMode, oracle.rate, includeVat]);

  // --- BLUEPRINT COMPLIANCE: RISK & CAPTCHA ---
  const generateRiskScore = () => {
    let score = 10;
    if (navigator.webdriver) score += 50; // Bot detection
    if (parseFloat(costInput) > 5000000) score += 30; // High value
    return score;
  };

  const initCaptcha = () => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    setCaptchaProblem({ q: `${num1} + ${num2}`, a: num1 + num2 });
    setShowCaptcha(true);
    setCaptchaAnswer("");
  };

  const handleGenerate = async () => {
    if (!productName || parseFloat(costInput) <= 0)
      return toast.error("Complete product details");

    // 1. Calculate Risk
    const riskScore = generateRiskScore();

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

    const effectiveRate =
      uiMode === "protected"
        ? oracle.rate
        : pegCurrency === "NGN"
          ? 1
          : parseFloat(manualRate) || oracle.rate;
    if (effectiveRate <= 0) {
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
        uiMode,
        currentRate: effectiveRate,
        pegCurrency,
        riskScore,
        includeVat,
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
        toast.success("Tag Generated & Ledger Updated");
        setShowCaptcha(false); // Reset state
      }
    } catch (err) {
      toast.error("System Error");
    } finally {
      setIsGenerating(false);
    }
  };

  if (generatedTag) {
    return (
      <div id="pegtag-result" className="space-y-4 animate-in zoom-in-95">
        <PegTagCard
          tag={generatedTag}
          merchantTier={merchantTier}
          customLogo={customLogo}
          customColor={customColor}
          businessName={businessName}
        />
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Button
              onClick={() =>
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(`*${generatedTag.productName}*\nPrice: ${formatNaira(generatedTag.finalPrice)}\nVerify: ${window.location.origin}/verify/${generatedTag.id}`)}`,
                  "_blank",
                )
              }
              className="flex-1 h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl shadow-lg shadow-green-100"
            >
              <MessageCircle className="mr-2 h-5 w-5" /> Send to Customer
            </Button>
            <DownloadReceiptButton
              elementId="tag-receipt"
              filename={`PegTag-${generatedTag.id}`}
            />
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
            autoFocus
            value={captchaAnswer}
            onChange={(e) => setCaptchaAnswer(e.target.value)}
            className="text-center font-bold text-lg mb-4 h-12"
            placeholder="Answer"
          />

          <Button
            onClick={handleGenerate}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold"
          >
            Verify & Lock Price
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

      {/* 1. PAYMENT METHOD — FX Protected vs Unprotected */}
      <div className="space-y-3">
        <div className="space-y-2">
          <ModeToggle
            mode={uiMode}
            onChange={(m) => {
              if (m === "protected" && tierConfig.paymentMethod === "manual") {
                toast.info("Upgrade to Starter to use FX Protected pricing.");
                return onUpgradeTrigger?.();
              }
              setUiMode(m);
            }}
            showRecommended={tierConfig.paymentMethod === "paystack"}
          />
          {tierConfig.paymentMethod === "manual" && (
            <span className="text-[9px] bg-slate-800 text-white px-2 py-1 rounded-full font-bold inline-flex items-center gap-1 shadow-sm">
              <Lock className="h-3 w-3" /> Starter
            </span>
          )}
        </div>
        {tierConfig.paymentMethod === "paystack" && uiMode === "protected" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-emerald-800 font-medium leading-relaxed">
              FX Protected locks your replacement cost—what it actually takes to put that item back on your shelf. {pegCurrency === "NGN" ? "Your Naira price is locked as-is." : `We convert your ${pegCurrency} cost to Naira at live rates, so you're never under-covered when the market moves.`} One tap to pay, one scan to verify.
            </p>
          </div>
        )}
        {tierConfig.paymentMethod === "paystack" && uiMode === "manual" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
              Unprotected: you set your replacement value in Naira—no live rates, no FX buffer. You call the number. Good when you know your cost and want full control. Buyers verify payment manually. PegTag does not hold or verify funds—you confirm payment before fulfilling.
            </p>
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        {/* Inputs */}
        <div className={cn("grid gap-3", uiMode === "protected" ? "grid-cols-2" : "grid-cols-1")}>
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">
              Currency
            </Label>
            <Select
              value={pegCurrency}
              onValueChange={(v) => setPegCurrency(v as CurrencyCode)}
            >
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
                (oracle.status === "LIVE" ||
                  oracle.status === "LIVE_SINGLE" ||
                  oracle.status === "LIVE_TRIANGULATED") &&
                  "animate-live-pulse border border-emerald-200/60 bg-emerald-50/30",
              )}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <Label className="text-[9px] font-black uppercase text-slate-400">
                  FX Rate
                </Label>
                {(oracle.status === "LIVE" ||
                  oracle.status === "LIVE_SINGLE" ||
                  oracle.status === "LIVE_TRIANGULATED") && (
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
                    className={cn(
                      "inline-flex items-center text-[9px] font-bold px-2 py-0.5 rounded-full tabular-nums",
                      pctChange > 0
                        ? "bg-red-500/15 text-red-600 border border-red-300/50"
                        : pctChange < 0
                          ? "bg-emerald-500/15 text-emerald-600 border border-emerald-300/50"
                          : "bg-slate-200/50 text-slate-600 border border-slate-200",
                    )}
                    title={
                      pctChange > 0
                        ? "Rate increased vs last refresh"
                        : pctChange < 0
                          ? "Rate decreased vs last refresh"
                          : "No change"
                    }
                  >
                    {pctChange > 0 ? "+" : ""}
                    {pctChange.toFixed(2)}%
                  </span>
                )}
              </div>
              <Input
                type="number"
                value={oracle.rate > 0 ? String(Math.round(oracle.rate)) : ""}
                onChange={(e) => setManualRate(e.target.value)}
                disabled
                placeholder={oracle.status === "LOADING" ? "Loading..." : undefined}
                className="h-10 font-bold"
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-[9px] font-black uppercase text-slate-400">
            Item Name
          </Label>
          <Input
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="h-10 font-bold"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">
              Cost ({CURRENCY_SYMBOLS[pegCurrency]})
            </Label>
            <Input
              type="number"
              value={costInput}
              onChange={(e) => setCostInput(e.target.value)}
              className="h-10 font-bold"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400">
              Margin %
            </Label>
            <Input
              type="number"
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
              className="h-10 font-bold"
            />
          </div>
        </div>

        {/* VAT (Nigeria: 7.5%) — legal disclaimer only when toggle is on */}
        <div className="space-y-2 rounded-xl border border-amber-100 bg-amber-50/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Label
                htmlFor="vat-toggle"
                className="text-xs font-bold uppercase text-slate-700 cursor-pointer"
              >
                Include VAT (7.5%)
              </Label>
              <Switch
                id="vat-toggle"
                checked={includeVat}
                onCheckedChange={setIncludeVat}
              />
            </div>
          </div>
          {includeVat && (
            <div className="flex gap-2 text-[10px] text-amber-800">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <p className="font-medium leading-relaxed">
                VAT (7.5%) applies only if you are registered with FIRS. Under the Finance Act 2019,
                registration is required when your annual taxable turnover reaches ₦25 million or more.
                If you are below that threshold or not registered, you must not charge VAT. Verify
                your status with FIRS before using this option.
              </p>
            </div>
          )}
        </div>

        {/* 2. DURATION RESTRICTION (Manifesto) */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
              Validity Duration
            </Label>
            {tierConfig.durationMax < 60 && (
              <span
                className="text-[9px] font-bold text-orange-500 cursor-pointer hover:underline flex items-center gap-1"
                onClick={onUpgradeTrigger}
              >
                <Crown className="w-3 h-3" /> Extend
              </span>
            )}
          </div>
          <Select value={validityDuration} onValueChange={setValidityDuration}>
            <SelectTrigger className="h-10 rounded-lg font-bold bg-white border-slate-200 text-sm">
              <SelectValue />
            </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10 min (Free)</SelectItem>
            {tierConfig.durationMax >= 20 && (
              <SelectItem value="20">20 min (Starter)</SelectItem>
            )}
            {tierConfig.durationMax >= 45 && (
              <SelectItem value="45">45 min (Growth)</SelectItem>
            )}
            {tierConfig.durationMax >= 60 && (
              <SelectItem value="60">60 min (Business)</SelectItem>
            )}
          </SelectContent>
          </Select>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
            Est. Final Price{includeVat ? " (incl. VAT)" : ""}
          </span>
          <p className="text-xl font-black text-slate-900">
            {formatNaira(basePrice)}
          </p>
        </div>
      </div>

      <Button
        onClick={handleGenerate}
        disabled={isGenerating}
        className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-black uppercase shadow-lg shadow-orange-500/20"
      >
        {isGenerating ? (
          <Loader2 className="animate-spin" />
        ) : (
          "Lock Price Tag"
        )}
      </Button>
    </div>
  );
}
