// src/app/verify/[id]/client.tsx
"use client";

import { useState, useEffect } from "react";
import { formatNaira, getValidityStatus } from "@/lib/pegtag";
import {
  ShieldCheck,
  AlertTriangle,
  UploadCloud,
  CreditCard,
  Clock,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  Receipt,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { uploadManualProofAction } from "@/app/actions/verify";
import { logPaymentStartAction } from "@/app/actions/analytics";

function generateBuyerRiskScore(): number {
  if (typeof navigator === "undefined") return 10;
  let score = 10;
  const ua = navigator.userAgent.toLowerCase();
  if ((navigator as { webdriver?: boolean }).webdriver) score += 50;
  if (ua.includes("headless") || ua.includes("phantom") || ua.includes("bot")) score += 40;
  if (ua.includes("curl") || ua.includes("python")) score += 30;
  return score;
}

export default function VerifyClient({ lockData }: { lockData: any }) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpired, setIsExpired] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(lockData.status);
  const [buyerCaptchaPassed, setBuyerCaptchaPassed] = useState(false);
  const [showBuyerCaptcha, setShowBuyerCaptcha] = useState(false);
  const [captchaProblem, setCaptchaProblem] = useState({ q: "", a: 0 });
  const [captchaAnswer, setCaptchaAnswer] = useState("");

  const merchant = lockData.merchants;
  const tag = lockData.tags;
  const isRestricted = merchant.integrity_status === "RESTRICTED";

  // Lock's payment method (set by merchant when creating): MANUAL or PAYSTACK
  const lockPaymentMethod = (lockData.payment_method || "MANUAL").toUpperCase();

  // Show bank details when lock expects manual payment and merchant has configured them
  const hasBankDetails =
    lockPaymentMethod === "MANUAL" &&
    !isRestricted &&
    merchant.bank_name &&
    merchant.bank_account_number &&
    merchant.bank_account_name;

  // Show Paystack: when lock expects Paystack, or when merchant is restricted (forced Paystack)
  const showPaystack = lockPaymentMethod === "PAYSTACK" || isRestricted;

  // Show manual upload: when lock expects manual and merchant is not restricted
  const showManualUpload = lockPaymentMethod === "MANUAL" && !isRestricted;

  const buyerRiskScore = typeof window !== "undefined" ? generateBuyerRiskScore() : 10;
  const needsBuyerCaptcha = buyerRiskScore > 30 && !buyerCaptchaPassed;

  const initBuyerCaptcha = () => {
    const n1 = Math.floor(Math.random() * 10) + 1;
    const n2 = Math.floor(Math.random() * 10) + 1;
    setCaptchaProblem({ q: `${n1} + ${n2}`, a: n1 + n2 });
    setCaptchaAnswer("");
    setShowBuyerCaptcha(true);
  };

  useEffect(() => {
    if (typeof window !== "undefined" && generateBuyerRiskScore() > 30) initBuyerCaptcha();
  }, []);

  const verifyBuyerCaptcha = () => {
    if (parseInt(captchaAnswer) === captchaProblem.a) {
      setBuyerCaptchaPassed(true);
      setShowBuyerCaptcha(false);
    } else {
      toast.error("Incorrect answer");
      initBuyerCaptcha();
    }
  };

  // Manifesto II.1: Scan is read-only. No database writes on QR scan.

  // Countdown Timer Logic
  useEffect(() => {
    if (currentStatus !== "ACTIVE") return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const validUntil = new Date(lockData.valid_until).getTime();
      const distance = validUntil - now;

      if (distance < 0) {
        clearInterval(interval);
        setIsExpired(true);
        setTimeLeft("00:00");
      } else {
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        setTimeLeft(
          `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`,
        );
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockData.valid_until, currentStatus]);

  // Handle File Upload (Manual Proof)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must be under 5MB");
      return;
    }

    // Telemetry: PAYMENT_START (buyer initiated manual path)
    logPaymentStartAction(lockData.id, "MANUAL").catch(console.error);

    setIsUploading(true);
    const formData = new FormData();
    formData.append("receipt", file);
    formData.append("lockId", lockData.id);

    try {
      const result = await uploadManualProofAction(formData);
      if (result.success) {
        setCurrentStatus("PENDING_VERIFICATION");
        toast.success("Proof secured in ledger.");
      } else {
        toast.error(result.message); // Will trigger if duplicate hash found
      }
    } catch (err) {
      toast.error("System Error during secure upload.");
    } finally {
      setIsUploading(false);
    }
  };

  // Paystack Integration
  const initializePaystack = () => {
    // Telemetry: PAYMENT_START (buyer initiated Paystack path)
    logPaymentStartAction(lockData.id, "PAYSTACK").catch(console.error);
    toast.info("Initializing Secure Gateway...");
    // window.PaystackPop.setup({ ... })
  };

  if (currentStatus === "PENDING_VERIFICATION" || currentStatus === "PAID") {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-8 text-center border border-slate-100/80 animate-in zoom-in-95">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {currentStatus === "PAID" ? "Payment Verified" : "Proof Submitted"}
          </h2>
          <p className="text-sm text-slate-500 mt-2 font-medium">
            {currentStatus === "PAID"
              ? "The merchant's automated ledger has confirmed this transaction."
              : "Awaiting merchant manual verification. Do not close this dispute window."}
          </p>
        </div>
      </main>
    );
  }

  const brandColor = merchant.brand_color || "#ea580c";
  const logoUrl = merchant.logo_url;
  const hasBranding = logoUrl || merchant.business_name;
  const logoFullUrl =
    logoUrl && process.env.NEXT_PUBLIC_SUPABASE_URL
      ? logoUrl.startsWith("http")
        ? logoUrl
        : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${logoUrl}`
      : null;

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden border border-slate-100/80">
        {/* Header & Immutables */}
        <div
          className={cn(
            "p-8 text-center border-b relative",
            hasBranding ? "text-white" : "bg-slate-50",
          )}
          style={hasBranding ? { backgroundColor: brandColor } : undefined}
        >
          <div
            className={cn(
              "absolute top-4 right-4 px-3 py-1 rounded-full flex items-center gap-1.5 text-xs font-bold shadow-sm",
              hasBranding ? "bg-white/20 border border-white/30" : "bg-white border border-slate-200 text-slate-600",
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span className={isExpired ? "text-red-300" : hasBranding ? "text-white" : "text-orange-600"}>
              {isExpired ? "EXPIRED" : timeLeft}
            </span>
          </div>
          {hasBranding && logoFullUrl && (
            <img
              src={logoFullUrl}
              alt={merchant.business_name || "Logo"}
              className="h-10 w-auto max-w-[100px] object-contain mx-auto mb-3 opacity-95"
            />
          )}
          <p
            className={cn(
              "text-[10px] font-semibold uppercase tracking-widest mt-4 mb-1",
              hasBranding ? "text-white/90" : "text-slate-400",
            )}
          >
            {merchant.business_name
              ? `${merchant.business_name} — ${tag.product_name}`
              : `Locked Price for ${tag.product_name}`}
          </p>
          <h1
            className={cn(
              "text-3xl font-bold tracking-tight",
              hasBranding ? "text-white" : "text-slate-900",
            )}
          >
            {formatNaira(lockData.final_price)}
          </h1>
          <div
            className={cn(
              "mt-2 flex items-center justify-center gap-1.5",
              hasBranding ? "text-white/80" : "text-slate-500",
            )}
          >
            <Receipt className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[10px] font-semibold uppercase tracking-wide">
              {lockData.includes_vat ? "VAT inclusive" : "VAT exclusive"}
            </span>
          </div>

          <div
            className={cn(
              "mt-4 flex flex-wrap items-center justify-center gap-2 text-[10px] font-mono",
              hasBranding ? "text-white/90" : "text-slate-400",
            )}
          >
            <span className={cn(
              "px-3 py-1.5 rounded-lg flex items-center gap-1.5",
              hasBranding ? "bg-white/20 border border-white/30" : "bg-white border border-slate-200",
            )}>
              <ShieldCheck className={cn("w-3.5 h-3.5 shrink-0", hasBranding ? "text-emerald-300" : "text-emerald-500")} />
              Trust: {lockData.trust_score_snapshot != null ? Math.round(Number(lockData.trust_score_snapshot)) : "—"}
            </span>
            <span className={cn(
              "px-3 py-1.5 rounded-lg",
              hasBranding ? "bg-white/20 border border-white/30" : "bg-white border border-slate-200",
            )}>
              FX rate at lock: ₦{lockData.fx_rate_snapshot != null ? Number(lockData.fx_rate_snapshot).toLocaleString() : "—"}
            </span>
            <span className={cn(
              "px-3 py-1.5 rounded-lg",
              hasBranding ? "bg-white/20 border border-white/30 text-orange-200" : "bg-white border border-slate-200 text-orange-500",
            )}>
              ID: {lockData.id.split("-").pop()}
            </span>
          </div>
        </div>

        {/* Bank Details — Shown when lock uses manual payment and merchant has configured */}
        {hasBankDetails && (
          <div className="p-6 border-b border-slate-100 bg-amber-50/30">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="h-4 w-4 text-slate-600" />
              <h3 className="text-[10px] font-black uppercase text-slate-600 tracking-widest">
                Pay to this account
              </h3>
            </div>
            <div className="space-y-2 rounded-xl bg-white border border-amber-100 p-4 font-mono text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Bank</span>
                <span className="font-bold text-slate-900">{merchant.bank_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Account number</span>
                <span className="font-bold text-slate-900 tracking-wider">{merchant.bank_account_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Account name</span>
                <span className="font-bold text-slate-900">{merchant.bank_account_name}</span>
              </div>
            </div>
            <p className="text-[10px] text-amber-800 mt-3 font-medium leading-relaxed">
              You are responsible for verifying these details before transferring. Confirm the account matches the merchant.
            </p>
          </div>
        )}

        {/* Payment Fork (Manifesto III.2) + Smart Friction (risk-based captcha) */}
        <div className="p-8 space-y-6 bg-white relative">
          {showBuyerCaptcha && (
            <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center rounded-b-3xl p-6 border-t border-slate-100">
              <ShieldAlert className="w-10 h-10 text-orange-600 mb-3" />
              <h3 className="text-lg font-black text-slate-900 uppercase">Security Check</h3>
              <p className="text-xs text-slate-500 mb-4">Verify you are human to continue.</p>
              <div className="bg-slate-100 p-3 rounded-xl mb-4">
                <p className="text-xl font-mono font-black text-slate-900">{captchaProblem.q} = ?</p>
              </div>
              <input
                type="number"
                value={captchaAnswer}
                onChange={(e) => setCaptchaAnswer(e.target.value)}
                className="w-full max-w-[120px] text-center font-bold text-lg h-12 rounded-lg border border-slate-200 mb-4"
                placeholder="Answer"
              />
              <Button onClick={verifyBuyerCaptcha} className="w-full bg-orange-600 hover:bg-orange-700 hover:scale-[1.01] transition-all duration-200">
                Verify & Continue
              </Button>
            </div>
          )}
          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">
            {showPaystack && showManualUpload
              ? "Select Payment Method"
              : showPaystack
                ? "Pay with Paystack"
                : "Pay via Bank Transfer"}
          </h3>

          <div className="space-y-4">
            {showPaystack && (
              <Button
                disabled={isExpired || needsBuyerCaptcha}
                onClick={initializePaystack}
                className="w-full h-14 bg-slate-900 hover:bg-black hover:scale-[1.01] text-white font-bold rounded-xl flex items-center justify-between px-6 shadow-md transition-all duration-200 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" /> Paystack (Instant)
                </span>
                <ShieldCheck className="w-5 h-5 text-green-400" />
              </Button>
            )}

            {showManualUpload && (
              <div className="relative">
                <input
                  type="file"
                  id="proof-upload"
                  accept="image/*,.pdf"
                  onChange={handleFileUpload}
                  disabled={isExpired || isUploading || needsBuyerCaptcha}
                  className="hidden"
                />
                <Label htmlFor="proof-upload">
                  <div
                    className={`w-full h-14 font-bold rounded-xl flex items-center justify-between px-6 border-2 border-slate-200 cursor-pointer hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 ${isExpired || needsBuyerCaptcha ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    <span className="flex items-center gap-2 text-slate-700">
                      {isUploading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-5 h-5" />
                      )}
                      {isUploading
                        ? "Securing Proof..."
                        : "Upload Transfer Receipt"}
                    </span>
                  </div>
                </Label>
              </div>
            )}

            {isRestricted && !showManualUpload && (
              <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px] font-medium text-amber-800 leading-relaxed">
                  <strong>
                    Manual verification is disabled for this merchant.
                  </strong>{" "}
                  To protect your transaction, secure automated payment
                  processing via Paystack is required.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* LEGAL FOOTER (Manifesto Rule IV.1) */}
        <div className="bg-slate-50 p-6 border-t border-slate-100 text-center space-y-3">
          <p className="text-[9px] text-slate-400 font-medium leading-relaxed max-w-xs mx-auto">
            PegTag verifies payment provider events; it does not verify bank
            settlement or hold funds. By proceeding, you agree to our Terms of
            Infrastructure.
          </p>
          {hasBankDetails && (
            <p className="text-[9px] text-slate-500 font-medium leading-relaxed max-w-xs mx-auto">
              Bank details are provided by the merchant for convenience only. PegTag is not a payment processor, does not hold funds, and assumes no liability for transfer errors, fraud, or failed settlements. Verify all payment details before sending funds.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
