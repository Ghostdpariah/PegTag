// src/app/verify/[id]/client.tsx
"use client";

import { useState, useEffect } from "react";
import { usePaystackPayment } from "react-paystack";
import { formatNaira, PROOF_GRACE_MS } from "@/lib/pegtag";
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
  Tag,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { uploadManualProofAction, verifyLockPaymentAction, startLockValidityAction } from "@/app/actions/verify";
import { logPaymentStartAction } from "@/app/actions/analytics";

// RULE: Lock payments use MERCHANT Paystack only. Platform key is NEVER used here.
// @see PAYMENT_ARCHITECTURE.md
function PaystackPaymentButton({
  lockId,
  amount,
  publicKey,
  disabled,
  isVerifying,
  onSuccess,
  onClose,
  onBeforePay,
}: {
  lockId: string;
  amount: number;
  publicKey: string;
  disabled: boolean;
  isVerifying: boolean;
  onSuccess: () => void | Promise<void>;
  onClose: () => void;
  onBeforePay?: () => Promise<boolean>;
}) {
  const config = {
    reference: lockId,
    email: "receipt@pegtag.verify",
    amount,
    publicKey,
    metadata: {
      custom_fields: [
        { display_name: "Lock ID", variable_name: "lock_id", value: lockId },
      ],
    },
  };
  const initializePayment = usePaystackPayment(config);
  const handleClick = async () => {
    if (onBeforePay) {
      const ok = await onBeforePay();
      if (!ok) return;
    }
    logPaymentStartAction(lockId, "PAYSTACK").catch(console.error);
    initializePayment({ onSuccess, onClose });
  };
  return (
    <Button
      disabled={disabled}
      onClick={handleClick}
      className="w-full h-14 bg-slate-900 hover:bg-black hover:scale-[1.01] text-white font-bold rounded-xl flex items-center justify-between px-6 shadow-md transition-all duration-200 active:scale-[0.98]"
    >
      <span className="flex items-center gap-2">
        {isVerifying ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <CreditCard className="w-5 h-5" />
        )}{" "}
        {isVerifying ? "Verifying..." : "Pay with Paystack"}
      </span>
      <ShieldCheck className="w-5 h-5 text-green-400" />
    </Button>
  );
}

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

function isValidityNotStarted(validUntilStr: string): boolean {
  const validUntil = new Date(validUntilStr).getTime();
  return validUntil - Date.now() > ONE_YEAR_MS;
}

function generateBuyerRiskScore(): number {
  if (typeof navigator === "undefined") return 10;
  let score = 10;
  const ua = navigator.userAgent.toLowerCase();
  if ((navigator as { webdriver?: boolean }).webdriver) score += 50;
  if (ua.includes("headless") || ua.includes("phantom") || ua.includes("bot")) score += 40;
  if (ua.includes("curl") || ua.includes("python")) score += 30;
  return score;
}

export default function VerifyClient({
  lockData,
  isClaimer = true,
}: {
  lockData: any;
  isClaimer?: boolean;
}) {
  const [validUntil, setValidUntil] = useState(lockData.valid_until);
  const validityNotStarted = isValidityNotStarted(validUntil);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpired, setIsExpired] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isStartingValidity, setIsStartingValidity] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(lockData.status);
  const [buyerCaptchaPassed, setBuyerCaptchaPassed] = useState(false);
  const [showBuyerCaptcha, setShowBuyerCaptcha] = useState(false);
  const [captchaProblem, setCaptchaProblem] = useState({ q: "", a: 0 });
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);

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

  // Show Paystack: when lock expects Paystack (or restricted) AND merchant has connected their account
  const merchantHasPaystack = !!(merchant.paystack_public_key || "").trim();
  const showPaystack =
    (lockPaymentMethod === "PAYSTACK" || isRestricted) && merchantHasPaystack;
  const expectsPaystackButNotConnected =
    (lockPaymentMethod === "PAYSTACK" || isRestricted) && !merchantHasPaystack;

  // Show manual upload: when lock expects manual and merchant is not restricted
  const showManualUpload = lockPaymentMethod === "MANUAL" && !isRestricted;

  // Allow proof upload for 24h after payment window expires (buyer paid but forgot to upload)
  const [tick, setTick] = useState(0);
  const proofGraceEndMs = validUntil ? new Date(validUntil).getTime() + PROOF_GRACE_MS : 0;
  const now = Date.now();
  const withinProofGracePeriod =
    showManualUpload && validUntil && proofGraceEndMs > now;
  const proofGraceHoursLeft =
    withinProofGracePeriod && proofGraceEndMs
      ? Math.max(0, Math.ceil((proofGraceEndMs - now) / (60 * 60 * 1000)))
      : 0;
  const canUploadProof = showManualUpload && (!isExpired || withinProofGracePeriod);

  useEffect(() => {
    if (!withinProofGracePeriod) return;
    const id = setInterval(() => setTick((t) => t + 1), 60 * 1000);
    return () => clearInterval(id);
  }, [withinProofGracePeriod]);

  const buyerRiskScore = typeof window !== "undefined" ? generateBuyerRiskScore() : 10;
  const lockRiskSnapshot = Number(lockData.risk_score_snapshot ?? 10);
  const isHighValueLock = lockRiskSnapshot > 30;
  const needsBuyerCaptcha = (buyerRiskScore > 30 || isHighValueLock) && !buyerCaptchaPassed;

  const initBuyerCaptcha = () => {
    const n1 = Math.floor(Math.random() * 10) + 1;
    const n2 = Math.floor(Math.random() * 10) + 1;
    setCaptchaProblem({ q: `${n1} + ${n2}`, a: n1 + n2 });
    setCaptchaAnswer("");
    setShowBuyerCaptcha(true);
  };

  useEffect(() => {
    if (typeof window !== "undefined" && (generateBuyerRiskScore() > 30 || lockRiskSnapshot > 30)) {
      initBuyerCaptcha();
    }
  }, [lockRiskSnapshot]);

  const verifyBuyerCaptcha = () => {
    if (parseInt(captchaAnswer) === captchaProblem.a) {
      setBuyerCaptchaPassed(true);
      setShowBuyerCaptcha(false);
    } else {
      toast.error("Incorrect. Please try again.");
      initBuyerCaptcha();
    }
  };

  // Manifesto II.1: Scan is read-only. No database writes on QR scan.

  // When lock is EXPIRED from server, show expired state
  useEffect(() => {
    if (currentStatus === "EXPIRED") setIsExpired(true);
  }, [currentStatus]);

  // Countdown Timer Logic (only when validity has started)
  useEffect(() => {
    if (currentStatus !== "ACTIVE" || validityNotStarted) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const until = new Date(validUntil).getTime();
      const distance = until - now;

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
  }, [validUntil, currentStatus, validityNotStarted]);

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
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handlePaystackSuccess = async () => {
    setIsVerifyingPayment(true);
    try {
      const result = await verifyLockPaymentAction(lockData.id);
      if (result.success) {
        setCurrentStatus("PAID");
        toast.success("Payment verified");
      } else {
        toast.error(result.message || "Verification in progress. Refresh shortly.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  const handlePaystackClose = () => {
    toast.info("Payment cancelled");
  };

  const handleStartValidity = async (): Promise<boolean> => {
    setIsStartingValidity(true);
    try {
      const result = await startLockValidityAction(lockData.id);
      if (result.success) {
        setValidUntil(result.validUntil);
        return true;
      }
      toast.error(result.message);
      return false;
    } catch {
      toast.error("Something went wrong. Please try again.");
      return false;
    } finally {
      setIsStartingValidity(false);
    }
  };

  if (currentStatus === "PENDING_VERIFICATION" || currentStatus === "PAID") {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans" aria-live="polite">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-10 text-center border border-slate-200/80">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-sans">
            {currentStatus === "PAID" ? "Payment verified" : "Proof submitted"}
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            {currentStatus === "PAID"
              ? "The merchant's automated ledger has confirmed this transaction."
              : "Awaiting merchant manual verification. Do not close this dispute window."}
          </p>
        </div>
      </main>
    );
  }

  // Locked by another customer: validity started by someone else — only claimer can pay. Reduces disputes.
  const hasDeferredValidity = lockData.validity_minutes != null;
  const lockedByOther = hasDeferredValidity && !validityNotStarted && !isClaimer;
  if (lockedByOther && currentStatus === "ACTIVE") {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-10 text-center border border-slate-200/80">
          <div className="w-20 h-20 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-sans">
            Locked by another customer
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            Another customer has claimed this item. It&apos;s no longer available for payment. Please ask the merchant for a new price tag.
          </p>
        </div>
      </main>
    );
  }

  const brandColor = merchant.brand_color || "#ea580c";
  const logoUrl = merchant.logo_url;
  const useBrandedTag = lockData.use_branded_tag ?? true;
  const hasBranding = useBrandedTag && (logoUrl || merchant.business_name);
  const logoFullUrl =
    logoUrl && process.env.NEXT_PUBLIC_SUPABASE_URL
      ? logoUrl.startsWith("http")
        ? logoUrl
        : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${logoUrl}`
      : null;

  return (
    <main className="min-h-screen bg-slate-100 flex flex-col items-center py-10 sm:py-14 px-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden">
        {/* Price header */}
        <div
          className={cn(
            "relative pt-8 pb-8 px-6 sm:pt-10 sm:pb-10 sm:px-10",
            hasBranding ? "text-white" : "bg-slate-50/80",
          )}
          style={hasBranding ? { backgroundColor: brandColor } : undefined}
        >
          <div
            className={cn(
              "absolute top-5 right-5 shrink-0 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 z-10",
              hasBranding ? "bg-white/20" : "bg-white border border-slate-200 text-slate-600",
            )}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap tabular-nums">{isExpired ? "EXPIRED" : validityNotStarted ? "Ready" : timeLeft}</span>
          </div>
          <div className="flex flex-col items-center w-full space-y-2 text-center">
            {hasBranding && logoFullUrl && (
              <img
                src={logoFullUrl}
                alt={merchant.business_name || "Logo"}
                className="h-10 w-auto max-w-[100px] object-contain opacity-95 shrink-0 mx-auto"
              />
            )}
            <p className={cn("text-[10px] font-bold uppercase tracking-widest break-words max-w-full", hasBranding ? "text-white/90" : "text-slate-400")}>
              {merchant.business_name ? `${merchant.business_name} · ${tag.product_name}` : tag.product_name}
            </p>
            <h1 className={cn("text-3xl sm:text-4xl font-black tabular-nums tracking-tight font-sans w-full", hasBranding ? "text-white" : "text-slate-900")}>
              {formatNaira(lockData.final_price)}
            </h1>
            <div className={cn("flex items-center justify-center gap-1.5 text-[10px] font-medium", hasBranding ? "text-white/80" : "text-slate-500")}>
              <Receipt className="w-3.5 h-3.5 shrink-0" />
              {lockData.includes_vat ? "VAT inclusive" : "VAT exclusive"}
            </div>
            <div className={cn("mt-5 flex flex-wrap items-center justify-center gap-2 text-[10px] font-medium", hasBranding ? "text-white/85" : "text-slate-500")}>
              <span className={cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg", hasBranding ? "bg-white/20" : "bg-white border border-slate-200")}>
                <ShieldCheck className={cn("w-3.5 h-3.5 shrink-0", hasBranding ? "text-emerald-300" : "text-emerald-600")} />
                Trust {lockData.trust_score_snapshot != null ? Math.round(Number(lockData.trust_score_snapshot)) : "—"}
              </span>
              <span className={cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono tabular-nums", hasBranding ? "bg-white/20" : "bg-white border border-slate-200")}>
                ₦{(lockData.fx_rate_snapshot ?? 0).toLocaleString()} FX
              </span>
              <span className={cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono", hasBranding ? "bg-white/20" : "bg-white border border-slate-200")}>
                <Tag className="w-3.5 h-3.5 shrink-0" />
                #{lockData.id.split("-").pop()}
              </span>
            </div>
          </div>
        </div>

        {/* Bank details — shown after validity starts */}
        {hasBankDetails && !validityNotStarted && (
          <div className="px-6 sm:px-8 py-6 border-b border-slate-100 bg-amber-50/50">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-4 h-4 text-slate-600 shrink-0" />
              <p className="text-[10px] font-black uppercase text-slate-600 tracking-widest">Pay to this account</p>
            </div>
            <div className="rounded-xl bg-white border border-amber-100/80 p-5 font-mono text-sm space-y-3">
              <div className="flex justify-between items-baseline">
                <span className="text-slate-500 text-xs">Bank</span>
                <span className="font-semibold text-slate-900">{merchant.bank_name}</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-slate-500 text-xs">Account</span>
                <span className="font-semibold text-slate-900 tracking-wide">{merchant.bank_account_number}</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-slate-500 text-xs">Name</span>
                <span className="font-semibold text-slate-900">{merchant.bank_account_name}</span>
              </div>
            </div>
            <p className="text-[11px] text-amber-800/90 mt-4 leading-relaxed font-medium">
              You are responsible for verifying these details before transferring. Confirm the account matches the merchant.
            </p>
          </div>
        )}

        {/* Payment section */}
        <div className="relative px-6 sm:px-8 py-8 overflow-hidden">
          {showBuyerCaptcha && (
            <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-white p-6">
              <ShieldAlert className="w-10 h-10 text-orange-600 mb-3" />
              <p className="text-sm font-bold text-slate-900 mb-1">Security check</p>
              <p className="text-xs text-slate-500 mb-4">Verify you’re human to continue</p>
              <div className="bg-slate-100 px-4 py-3 rounded-xl mb-4">
                <p className="text-xl font-mono font-bold text-slate-900">{captchaProblem.q} = ?</p>
              </div>
              <Input
                type="number"
                value={captchaAnswer}
                onChange={(e) => setCaptchaAnswer(e.target.value)}
                placeholder="Answer"
                className="w-24 text-center font-bold text-lg h-12 mb-4"
              />
              <Button onClick={verifyBuyerCaptcha} className="w-full bg-orange-600 hover:bg-orange-700">
                Verify & Continue
              </Button>
            </div>
          )}
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-center mb-4">
            {validityNotStarted
              ? "Start payment"
              : showPaystack && showManualUpload
                ? "Payment method"
                : showPaystack
                  ? "Pay with Paystack"
                  : "Bank transfer"}
          </p>

          <div className="space-y-5 min-h-0">
            {validityNotStarted && (showPaystack || showManualUpload) && (
              <div className="space-y-4">
                <p className="text-sm text-slate-500 text-center leading-relaxed">
                  {showManualUpload
                    ? `Click below to start your ${lockData.validity_minutes ?? "X"}-minute payment window. Account details will appear above. Transfer, then upload your receipt.`
                    : `Click below to start your ${lockData.validity_minutes ?? "X"}-minute payment window. Complete payment before time runs out.`}
                </p>
                <Button
                  onClick={handleStartValidity}
                  disabled={isStartingValidity || needsBuyerCaptcha}
                  className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl"
                >
                  {isStartingValidity ? <Loader2 className="w-5 h-5 animate-spin" /> : <Clock className="w-5 h-5 shrink-0" />}
                  <span className="ml-2">Lock price for {lockData.validity_minutes ?? "X"} min</span>
                </Button>
              </div>
            )}
            {!validityNotStarted && showPaystack && (
              <PaystackPaymentButton
                lockId={lockData.id}
                amount={Math.round(Number(lockData.final_price) * 100)}
                publicKey={(merchant.paystack_public_key || "").trim()}
                disabled={isExpired || needsBuyerCaptcha || isVerifyingPayment}
                isVerifying={isVerifyingPayment}
                onSuccess={handlePaystackSuccess}
                onClose={handlePaystackClose}
              />
            )}
            {expectsPaystackButNotConnected && (
              <div className="flex items-start gap-3 p-5 rounded-xl bg-amber-50 border border-amber-100">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 leading-relaxed">This tag requires Paystack, but the merchant hasn&apos;t connected it yet. Ask them to connect Paystack in their PegTag settings.</p>
              </div>
            )}
            {showManualUpload && !validityNotStarted && (
              <div className="space-y-4">
                {!hasBankDetails ? (
                  <div className="flex items-start gap-3 p-5 rounded-xl bg-amber-50 border border-amber-100">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-800 leading-relaxed">The merchant hasn&apos;t set up bank details yet. Ask them to add their account in PegTag.</p>
                  </div>
                ) : (
                  <>
                    {withinProofGracePeriod && isExpired ? (
                      <p className="text-sm text-amber-700 font-medium leading-relaxed">
                        Payment window expired. You have {proofGraceHoursLeft} hour{proofGraceHoursLeft !== 1 ? "s" : ""} left to upload proof.
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500 leading-relaxed">Transfer to the account above, then upload your receipt.</p>
                    )}
                    <input
                      type="file"
                      id="proof-upload"
                      accept="image/*,.pdf"
                      onChange={handleFileUpload}
                      disabled={!canUploadProof || isUploading || needsBuyerCaptcha}
                      className="hidden"
                    />
                    <Label htmlFor="proof-upload">
                      <div
                        className={cn(
                          "w-full h-14 rounded-xl flex items-center justify-center gap-2 border-2 border-slate-200 font-bold cursor-pointer transition-colors",
                          !canUploadProof || needsBuyerCaptcha
                            ? "opacity-50 pointer-events-none"
                            : "hover:bg-slate-50 hover:border-slate-300",
                        )}
                      >
                        {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
                        {isUploading ? "Securing proof..." : "Upload receipt"}
                      </div>
                    </Label>
                  </>
                )}
              </div>
            )}

            {isRestricted && !showManualUpload && (
              <div className="flex items-start gap-3 p-5 rounded-xl bg-slate-50 border border-slate-200">
                <CreditCard className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700 leading-relaxed">This merchant uses Paystack for payments. Pay via Paystack (bank transfer, card, USSD, etc.) to complete your purchase.</p>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 sm:px-8 py-6 border-t border-slate-100 bg-slate-50/50 text-center space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed max-w-md mx-auto font-medium">
            PegTag does not process payments, hold funds, or verify bank settlement. PegTag verifies payment provider events only. By proceeding, you agree to our Terms of Infrastructure.
          </p>
          {showPaystack && (
            <p className="text-[11px] text-slate-500 leading-relaxed max-w-md mx-auto font-medium">
              Payments are processed by Paystack. PegTag is not a payment processor, does not hold funds, and assumes no liability for payment failures, fraud, or disputes. Funds go directly to the merchant.
            </p>
          )}
          {hasBankDetails && (
            <p className="text-[11px] text-slate-500 leading-relaxed max-w-md mx-auto font-medium">
              Bank details are provided by the merchant for convenience only. PegTag is not a payment processor, does not hold funds, and assumes no liability for transfer errors, fraud, or failed settlements. Verify all payment details before sending funds.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
