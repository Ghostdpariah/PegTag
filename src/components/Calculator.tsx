"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Loader2,
  MessageCircle,
  RefreshCw,
  AlertCircle,
  Zap,
  Lock,
} from "lucide-react";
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

// ✅ UPDATE 1: Added Yuan Symbol
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  GBP: "£",
  EUR: "€",
  CNY: "¥",
  NGN: "₦",
};

const VAT_RATE = 0.075;

// ✅ NEW INTERFACE
interface CalculatorProps {
  isPro?: boolean;
}

export function Calculator({ isPro = false }: CalculatorProps) {
  const [mounted, setMounted] = useState(false);
  const [oracle, setOracle] = useState<{
    rate: number;
    status: OracleStatus;
    bufferBps: number;
  }>({
    rate: 0,
    status: "LOADING",
    bufferBps: 150,
  });

  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);
  const [pegCurrency, setPegCurrency] = useState<CurrencyCode>("USD");
  const [uiMode, setUiMode] = useState<"protected" | "manual">("protected");
  const [productName, setProductName] = useState("");
  const [costInput, setCostInput] = useState("");
  const [margin, setMargin] = useState("15");
  const [includeVat, setIncludeVat] = useState(false);

  const [validityDuration, setValidityDuration] = useState("60");

  const [manualRate, setManualRate] = useState<string>("");
  const [generatedTag, setGeneratedTag] = useState<PegTagData | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isFetchingRate, setIsFetchingRate] = useState(false);
  const [basePrice, setBasePrice] = useState(0);
  const [isCalculatingPrice, setIsCalculatingPrice] = useState(false);

  // ✅ TRACKER: How many tags has this guest made?
  const [guestCreditsUsed, setGuestCreditsUsed] = useState(0);

  const isTabVisible = useRef(true);
  const lastNetworkCall = useRef<number>(0);

  useEffect(() => {
    setMounted(true);
    // ✅ Load credits from storage
    const stored = localStorage.getItem("pegtag_guest_count");
    setGuestCreditsUsed(stored ? parseInt(stored) : 0);
  }, []);

  const fetchOracle = useCallback(
    (force = false) => {
      const now = Date.now();
      if (!force && now - lastNetworkCall.current < 10000) {
        return;
      }

      lastNetworkCall.current = now;
      setIsFetchingRate(true);

      // This URL will now handle currency=CNY automatically
      fetch(`/api/oracle?currency=${pegCurrency}`)
        .then((res) => {
          if (!res.ok) throw new Error("Rate fetch failed");
          return res.json();
        })
        .then((data) => {
          console.log(
            `📡 Oracle Sync [${new Date().toLocaleTimeString()}]:`,
            data.rate,
          );
          setOracle({
            rate: data.rate,
            status: data.status || "LIVE",
            bufferBps: data.bufferBps || 150,
          });
          setLastFetchTime(new Date());
        })
        .catch((err) => {
          console.error(err);
          setOracle((prev) => ({ ...prev, status: "STALE" }));
        })
        .finally(() => {
          setIsFetchingRate(false);
        });
    },
    [pegCurrency],
  );

  useEffect(() => {
    if (!mounted) return;
    fetchOracle(true);
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isTabVisible.current = false;
      } else {
        isTabVisible.current = true;
        if (!generatedTag) fetchOracle();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const interval = setInterval(() => {
      if (!generatedTag && isTabVisible.current) {
        fetchOracle();
      }
    }, 60000);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchOracle, mounted, generatedTag]);

  useEffect(() => {
    if (uiMode === "protected" && oracle.rate > 0) {
      setManualRate(oracle.rate.toString());
    }
  }, [oracle.rate, uiMode]);

  // 🧮 PRICE CALCULATION LOGIC
  useEffect(() => {
    const costValue = parseFloat(costInput) || 0;
    const marginValue = parseFloat(margin) || 0;
    const effectiveRate =
      uiMode === "protected"
        ? oracle.rate
        : parseFloat(manualRate) || oracle.rate;

    if (costValue === 0) {
      setBasePrice(0);
      return;
    }

    const calculateTimer = setTimeout(async () => {
      setIsCalculatingPrice(true);
      const response = await consultOracleAction(
        costValue,
        marginValue,
        effectiveRate,
        uiMode,
      );
      if (response.success) {
        setBasePrice(response.price);
      }
      setIsCalculatingPrice(false);
    }, 500);

    return () => clearTimeout(calculateTimer);
  }, [costInput, margin, manualRate, uiMode, oracle.rate]);

  const costValue = parseFloat(costInput) || 0;
  const marginValue = parseFloat(margin) || 0;
  const vatAmount = includeVat ? basePrice * VAT_RATE : 0;
  const totalPrice = basePrice + vatAmount;
  const effectiveRate =
    uiMode === "protected"
      ? oracle.rate
      : parseFloat(manualRate) || oracle.rate;

  // ✅ LOGIC FIX: Determine if limit is actually reached
  // If isPro is true, this is ALWAYS false.
  const isLimitReached = !isPro && guestCreditsUsed >= 5;

  const handleGenerate = async () => {
    // ✅ GUEST LIMIT CHECK
    if (isLimitReached) {
      toast.info("You've hit the guest limit!", {
        description: "Create a free account to generate unlimited tags.",
        action: {
          label: "Sign Up Free",
          // ✅ FIX: Redirect to /auth (Magic Link), NOT /login
          onClick: () => (window.location.href = "/auth"),
        },
        duration: 5000,
      });
      return;
    }

    if (!productName.trim()) {
      toast.error("Describe the item first");
      document.getElementById("product-name-input")?.focus();
      return;
    }
    if (costValue <= 0) {
      toast.error("Enter a cost price");
      document.getElementById("cost-input")?.focus();
      return;
    }

    setIsGenerating(true);
    fetchOracle(true);

    try {
      let effectiveMargin = marginValue;
      if (includeVat) {
        effectiveMargin = ((1 + marginValue / 100) * (1 + VAT_RATE) - 1) * 100;
      }

      const result = await createPegTagAction({
        productName: includeVat ? `${productName} (VAT Incl.)` : productName,
        costInput: costValue,
        margin: effectiveMargin,
        validityMinutes: parseInt(validityDuration),
        uiMode,
        currentRate: effectiveRate,
        pegCurrency,
      });

      if (result.success) {
        setGeneratedTag(result.tag);
        toast.success("Tag Generated Successfully");

        // ✅ ONLY Increment Guest Limit if NOT Pro
        if (!isPro) {
          const newCount = guestCreditsUsed + 1;
          setGuestCreditsUsed(newCount);
          localStorage.setItem("pegtag_guest_count", newCount.toString());
          window.dispatchEvent(new Event("storage"));
        }

        setTimeout(() => {
          document
            .getElementById("pegtag-result")
            ?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error("System Error");
    } finally {
      setIsGenerating(false);
    }
  };

  if (!mounted)
    return <div className="h-[400px] bg-slate-50 animate-pulse rounded-3xl" />;

  if (generatedTag) {
    return (
      <div
        id="pegtag-result"
        className="space-y-4 animate-in zoom-in-95 duration-300"
      >
        <div id="tag-receipt">
          <PegTagCard tag={generatedTag} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Button
              onClick={() => {
                const text = `*${generatedTag.productName}*\nPrice: ${formatNaira(generatedTag.finalPrice)}\nVerify: ${window.location.origin}/verify/${generatedTag.id}`;
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(text)}`,
                  "_blank",
                );
              }}
              className="flex-1 h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl shadow-lg shadow-green-100"
            >
              <MessageCircle className="mr-2 h-5 w-5" /> Share to WhatsApp
            </Button>
            <div className="flex items-center">
              <DownloadReceiptButton
                elementId="tag-receipt"
                filename={`PegTag-${generatedTag.id}`}
              />
            </div>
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

  return (
    <div className="space-y-4">
      <ModeToggle mode={uiMode} onChange={setUiMode} />

      <div
        className={
          uiMode === "manual"
            ? "opacity-50 grayscale transition-all"
            : "transition-all"
        }
      >
        <OracleRateDisplay
          rate={oracle.rate}
          currency={pegCurrency}
          status={oracle.status}
          bufferBps={uiMode === "protected" ? oracle.bufferBps : 0}
          lastFetch={lastFetchTime}
        />
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
        {/* ... INPUTS SAME AS BEFORE ... */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
              Currency
            </Label>
            <Select
              value={pegCurrency}
              onValueChange={(v) => setPegCurrency(v as CurrencyCode)}
            >
              <SelectTrigger className="h-10 rounded-lg font-bold bg-slate-50 border-slate-200 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">🇺🇸 USD</SelectItem>
                <SelectItem value="GBP">🇬🇧 GBP</SelectItem>
                <SelectItem value="EUR">🇪🇺 EUR</SelectItem>
                {/* ✅ UPDATE 2: Added CNY Option */}
                <SelectItem value="CNY">🇨🇳 CNY (Yuan)</SelectItem>
                <SelectItem value="NGN">🇳🇬 NGN</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                {pegCurrency === "NGN" ? "Fixed Rate" : "FX Rate"}
              </Label>
              {uiMode === "protected" && pegCurrency !== "NGN" && (
                <button
                  onClick={() => fetchOracle(true)}
                  disabled={isFetchingRate}
                  className="text-slate-400 hover:text-blue-600 transition-colors"
                  title="Force Refresh"
                >
                  <RefreshCw
                    className={
                      isFetchingRate ? "h-3 w-3 animate-spin" : "h-3 w-3"
                    }
                  />
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                ₦
              </span>
              <Input
                type="number"
                value={manualRate}
                onChange={(e) => setManualRate(e.target.value)}
                disabled={uiMode === "protected" || pegCurrency === "NGN"}
                className={`h-10 pl-7 rounded-lg font-bold text-sm transition-all ${
                  isFetchingRate ? "opacity-50" : "opacity-100"
                } ${
                  uiMode === "manual" && pegCurrency !== "NGN"
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-slate-50 text-slate-500 border-slate-200"
                }`}
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
            Item Name
          </Label>
          <Input
            id="product-name-input"
            placeholder="e.g. iPhone 15 Pro Max"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="h-10 rounded-lg border-slate-200 text-sm placeholder:text-slate-300 focus:border-orange-500 focus:ring-orange-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 items-end">
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
              Cost
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                {CURRENCY_SYMBOLS[pegCurrency] || "$"}
              </span>
              <Input
                id="cost-input"
                type="number"
                value={costInput}
                onChange={(e) => setCostInput(e.target.value)}
                placeholder="0"
                className="h-10 pl-6 rounded-lg font-bold border-slate-200 text-sm focus:border-orange-500 focus:ring-orange-500"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest flex justify-between">
              <span>Profit Margin %</span>
            </Label>
            <Input
              type="number"
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
              className="h-10 rounded-lg font-bold border-slate-200 text-sm focus:border-orange-500 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
            Validity Period
          </Label>
          <Select value={validityDuration} onValueChange={setValidityDuration}>
            <SelectTrigger className="h-10 rounded-lg font-bold bg-white border-slate-200 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 Minutes</SelectItem>
              <SelectItem value="60">1 Hour</SelectItem>
              <SelectItem value="1440">24 Hours</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-[10px] text-slate-400 font-medium">
            *Longer durations require a Pro Account
          </p>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
            <input
              type="checkbox"
              id="vat-toggle"
              checked={includeVat}
              onChange={(e) => setIncludeVat(e.target.checked)}
              className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500 border-slate-300 cursor-pointer"
            />
            <label
              htmlFor="vat-toggle"
              className="text-xs font-bold text-slate-600 cursor-pointer select-none flex-1"
            >
              Add 7.5% VAT (Tax Act 2025)
            </label>
            {includeVat && (
              <span className="text-[10px] font-black text-slate-400 bg-white px-1.5 py-0.5 rounded border">
                +₦{formatNaira(vatAmount)}
              </span>
            )}
          </div>
          {includeVat && (
            <div className="flex gap-2 p-2.5 bg-amber-50 text-amber-800 rounded-lg border border-amber-100">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="text-[10px] leading-tight font-medium">
                <strong>Legal Warning:</strong> Only charge VAT if you have a
                TIN and turnover &gt;₦25M.
              </p>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
              Est. Price {includeVat ? "(Inc. VAT)" : ""}
            </span>
          </div>
          {isCalculatingPrice ? (
            <div className="h-6 w-24 bg-slate-100 animate-pulse rounded" />
          ) : (
            <div className="text-right">
              <p
                className={`text-lg font-black ${costValue > 0 ? (uiMode === "protected" ? "text-green-600" : "text-amber-600") : "text-slate-200"}`}
              >
                {formatNaira(totalPrice)}
              </p>
            </div>
          )}
        </div>
      </div>

      <Button
        // ✅ FIX: Use 'isLimitReached' to decide action
        onClick={() =>
          isLimitReached ? (window.location.href = "/auth") : handleGenerate()
        }
        disabled={isGenerating}
        className={`w-full h-14 rounded-xl font-black uppercase shadow-lg transition-all active:scale-[0.98] ${
          isLimitReached
            ? "bg-slate-300 text-slate-500 shadow-none hover:bg-slate-300"
            : "bg-orange-600 hover:bg-orange-700 text-white shadow-orange-100"
        }`}
      >
        {isGenerating ? (
          <Loader2 className="animate-spin" />
        ) : isLimitReached ? (
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4" /> Limit Reached (Sign Up)
          </div>
        ) : (
          "Generate Tag"
        )}
      </Button>

      <div className="flex items-center justify-center gap-1.5 opacity-60">
        <Zap className="h-3 w-3 text-slate-400" />
        <span className="text-[10px] font-semibold text-slate-400">
          Prices are cryptographically signed & tamper-proof
        </span>
      </div>
    </div>
  );
}
