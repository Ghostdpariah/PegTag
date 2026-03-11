// src/app/verify/[id]/client.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { uploadManualProofAction, verifyLockPaymentAction, startLockValidityAction, claimManualPaidAction, updateLockQuantityAction } from "@/app/actions/verify";
import { submitPriceRequestAction, getNegotiationStatusAction } from "@/app/actions/negotiation";
import { logPaymentStartAction } from "@/app/actions/analytics";
import { PegTagLogo } from "@/components/PegTagLogo";
import { PEGTAG_BRAND_COLOR } from "@/lib/brand";
import { getVerifyPaymentFlags, normalizeLockPaymentMethod } from "@/lib/verify-payment-flags";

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
        {isVerifying ? "Verifying..." : "Pay online"}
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

const EMPTY_MERCHANT_FOR_FLAGS = {
  integrity_status: null,
  paystack_public_key: null,
  bank_name: null,
  bank_account_number: null,
  bank_account_name: null,
} as const;

export default function VerifyClient({
  lockData,
  isClaimer = true,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- lock shape varies from DB; validated before use
  lockData: any;
  isClaimer?: boolean;
}) {
  const [validUntil, setValidUntil] = useState(
    () => (typeof lockData?.valid_until === "string" ? lockData.valid_until : "2099-12-31T23:59:59Z"),
  );
  const validityNotStarted = isValidityNotStarted(validUntil);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpired, setIsExpired] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isStartingValidity, setIsStartingValidity] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(lockData?.status ?? "ACTIVE");
  const [buyerCaptchaPassed, setBuyerCaptchaPassed] = useState(false);
  const [showBuyerCaptcha, setShowBuyerCaptcha] = useState(false);
  const [captchaProblem, setCaptchaProblem] = useState({ q: "", a: 0 });
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [negotiationProposedPrice, setNegotiationProposedPrice] = useState("");
  const [negotiationEmail, setNegotiationEmail] = useState("");
  const [negotiationNote, setNegotiationNote] = useState("");
  const [isSubmittingNegotiation, setIsSubmittingNegotiation] = useState(false);
  const [negotiationStatus, setNegotiationStatus] = useState<"pending" | "accepted" | "rejected" | null>(null);
  const [isCheckingResponse, setIsCheckingResponse] = useState(false);
  const [showLockConfirm, setShowLockConfirm] = useState(false);
  const [buyerConfirmedPaid, setBuyerConfirmedPaid] = useState(false);
  const [showDonePayingView, setShowDonePayingView] = useState(false);
  const [isClaimingPaid, setIsClaimingPaid] = useState(false);
  const [displayFinalPrice, setDisplayFinalPrice] = useState<number>(Number(lockData?.final_price) || 0);
  const [displayQuantity, setDisplayQuantity] = useState<number>(Number(lockData?.quantity) || 1);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);
  const [, setProofGraceTick] = useState(0);

  const router = useRouter();
  const merchant = lockData?.merchants;
  const tag = lockData?.tags;

  const lockPaymentMethod = normalizeLockPaymentMethod(lockData?.payment_method as string | null | undefined);
  const paymentFlags = getVerifyPaymentFlags({
    lockPaymentMethod,
    merchant: merchant ?? EMPTY_MERCHANT_FOR_FLAGS,
  });
  const {
    showManualUpload,
    showPaystack,
    expectsPaystackButNotConnected,
    hasBankDetails,
    isRestricted,
  } = paymentFlags;

  const proofGraceEndMs = validUntil ? new Date(validUntil).getTime() + PROOF_GRACE_MS : 0;
  const now = Date.now();
  const withinProofGracePeriod =
    showManualUpload && validUntil && proofGraceEndMs > now;
  const proofGraceHoursLeft =
    withinProofGracePeriod && proofGraceEndMs
      ? Math.max(0, Math.ceil((proofGraceEndMs - now) / (60 * 60 * 1000)))
      : 0;
  const canUploadProof = showManualUpload && (!isExpired || withinProofGracePeriod);

  const buyerRiskScore = typeof window !== "undefined" ? generateBuyerRiskScore() : 10;
  const lockRiskSnapshot = Number(lockData?.risk_score_snapshot ?? 10);
  const isHighValueLock = lockRiskSnapshot > 30;
  const needsBuyerCaptcha = (buyerRiskScore > 30 || isHighValueLock) && !buyerCaptchaPassed;

  const initBuyerCaptcha = () => {
    const n1 = Math.floor(Math.random() * 10) + 1;
    const n2 = Math.floor(Math.random() * 10) + 1;
    setCaptchaProblem({ q: `${n1} + ${n2}`, a: n1 + n2 });
    setCaptchaAnswer("");
    setShowBuyerCaptcha(true);
  };

  const verifyBuyerCaptcha = () => {
    if (parseInt(captchaAnswer) === captchaProblem.a) {
      setBuyerCaptchaPassed(true);
      setShowBuyerCaptcha(false);
    } else {
      toast.error("Incorrect. Please try again.");
      initBuyerCaptcha();
    }
  };

  useEffect(() => {
    if (!withinProofGracePeriod) return;
    const id = setInterval(() => setProofGraceTick((t) => t + 1), 60 * 1000);
    return () => clearInterval(id);
  }, [withinProofGracePeriod]);

  useEffect(() => {
    if (typeof window !== "undefined" && (generateBuyerRiskScore() > 30 || lockRiskSnapshot > 30)) {
      initBuyerCaptcha();
    }
  }, [lockRiskSnapshot]);

  useEffect(() => {
    if (lockData?.final_price != null) setDisplayFinalPrice(Number(lockData.final_price));
    if (lockData?.quantity != null) setDisplayQuantity(Number(lockData.quantity));
  }, [lockData?.id, lockData?.final_price, lockData?.quantity]);

  useEffect(() => {
    if (currentStatus === "EXPIRED") setIsExpired(true);
  }, [currentStatus]);

  useEffect(() => {
    if (currentStatus !== "ACTIVE" || validityNotStarted) return;

    const interval = setInterval(() => {
      const nowMs = new Date().getTime();
      const until = new Date(validUntil).getTime();
      const distance = until - nowMs;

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

  if (!lockData || !merchant || !tag) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-10 text-center border border-slate-200/80">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Invalid or expired tag</h2>
          <p className="text-sm text-slate-500 mt-2">This price tag may have been removed. Ask the merchant for a new link.</p>
        </div>
      </main>
    );
  }

  const priceNegotiable = lockData.price_negotiable === true;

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
        toast.error(result.message ?? "Upload failed. Please try again.");
      }
    } catch {
      toast.error("Something went wrong. Please try again or contact support@pegtag.io if it keeps failing.");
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

  const handleSubmitNegotiation = async () => {
    const price = parseFloat(negotiationProposedPrice.replace(/,/g, ""));
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Enter a valid price.");
      return;
    }
    const email = negotiationEmail.trim().toLowerCase();
    if (!email) {
      toast.error("Enter your email so we can notify you when the merchant responds.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setIsSubmittingNegotiation(true);
    try {
      const result = await submitPriceRequestAction({
        lockId: lockData.id,
        proposedPrice: price,
        buyerEmail: email,
        note: negotiationNote.trim() || undefined,
      });
      if (result.success) {
        setNegotiationStatus("pending");
        toast.success("Negotiation sent. We'll email you when the merchant responds.");
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmittingNegotiation(false);
    }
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

  const tagRow = tag == null ? null : Array.isArray(tag) ? tag[0] : tag;
  const productName = (tagRow as { product_name?: string } | null)?.product_name ?? "Item";
  const quantityTiers = (tagRow as { quantity_tiers?: Array<{ min_qty: number; max_qty: number | null; unit_price_peg: number }> } | null)?.quantity_tiers ?? null;
  const hasQuantityTiers = Array.isArray(quantityTiers) && quantityTiers.length > 0;
  const lockShortId = lockData?.id?.split("-").pop() ?? "";
  const contactWhatsapp = (merchant as { contact_whatsapp?: string | null } | null)?.contact_whatsapp?.trim() || null;

  const handleQuantityChange = async (qty: number) => {
    if (!hasQuantityTiers || !lockData?.id || qty < 1 || !validityNotStarted) return;
    setIsUpdatingQuantity(true);
    try {
      const result = await updateLockQuantityAction(lockData.id, qty);
      if (result.success && "finalPrice" in result) {
        setDisplayFinalPrice(result.finalPrice);
        setDisplayQuantity(result.quantity);
      } else {
        toast.error(typeof result === "object" && "message" in result ? result.message : "Failed to update quantity.");
      }
    } catch {
      toast.error("Failed to update quantity.");
    } finally {
      setIsUpdatingQuantity(false);
    }
  };
  const buildContactMerchantUrl = () => {
    if (!contactWhatsapp) return null;
    const msg = `Hi, I just paid for ${productName} (Lock #${lockShortId}). Please let me know about delivery.`;
    const encoded = encodeURIComponent(msg);
    if (contactWhatsapp.startsWith("http")) {
      const sep = contactWhatsapp.includes("?") ? "&" : "?";
      return `${contactWhatsapp}${sep}text=${encoded}`;
    }
    return `https://wa.me/${contactWhatsapp}?text=${encoded}`;
  };
  const contactMerchantUrl = buildContactMerchantUrl();

  // Buyer clicked "I've paid, close window" (no receipt uploaded or upload failed)
  if (showDonePayingView) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans" aria-live="polite">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-10 text-center border border-slate-200/80 space-y-6">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-sans">
            You&apos;ve indicated you&apos;ve paid
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            You can return to this link anytime to upload a receipt if you have one. The merchant will confirm payment when the funds reach their account.
          </p>
          {contactMerchantUrl && (
            <Button
              onClick={() => window.open(contactMerchantUrl, "_blank")}
              className="w-full h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl flex items-center justify-center gap-2"
            >
              <MessageCircle className="h-5 w-5" /> Contact merchant on WhatsApp
            </Button>
          )}
          <p className="text-sm font-medium text-slate-600 bg-slate-100 rounded-xl px-4 py-3">
            Close this tab when you&apos;re done: tap the X on the tab, or press <kbd className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-200">Cmd+W</kbd> (Mac) / <kbd className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-200">Ctrl+W</kbd> (Windows).
          </p>
          <Button
            onClick={() => {
              if (typeof window !== "undefined" && window.close) {
                window.close();
              }
            }}
            className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold h-12 rounded-xl"
          >
            I&apos;m done
          </Button>
        </div>
      </main>
    );
  }

  if (currentStatus === "PENDING_VERIFICATION" || currentStatus === "PAID") {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans" aria-live="polite">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-10 text-center border border-slate-200/80 space-y-6">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-sans">
            {currentStatus === "PAID" ? "Payment verified" : "Proof submitted"}
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            {currentStatus === "PAID"
              ? "The merchant's automated ledger has confirmed this transaction."
              : "You've confirmed you've paid and submitted your receipt. The merchant will verify in their Dashboard → Dispute Center. They’ll mark it paid once the funds are in their account."}
          </p>
          {contactMerchantUrl && (
            <Button
              onClick={() => window.open(contactMerchantUrl, "_blank")}
              className="w-full h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl flex items-center justify-center gap-2"
            >
              <MessageCircle className="h-5 w-5" /> Contact merchant on WhatsApp
            </Button>
          )}
          <p className="text-sm font-medium text-slate-600 bg-slate-100 rounded-xl px-4 py-3">
            Close this tab when you&apos;re done: tap the X on the tab, or press <kbd className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-200">Cmd+W</kbd> (Mac) / <kbd className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-200">Ctrl+W</kbd> (Windows).
          </p>
          <Button
            onClick={() => {
              if (typeof window !== "undefined" && window.close) {
                window.close();
              }
            }}
            className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold h-12 rounded-xl"
          >
            I&apos;m done
          </Button>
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

  const merchantColor = merchant.brand_color || "#ea580c";
  const logoUrl = merchant.logo_url;
  const useBrandedTag = lockData.use_branded_tag ?? true;
  const hasBranding = useBrandedTag && (logoUrl || merchant.business_name);
  const brandColor = hasBranding ? merchantColor : PEGTAG_BRAND_COLOR;
  const logoFullUrl =
    logoUrl && process.env.NEXT_PUBLIC_SUPABASE_URL
      ? logoUrl.startsWith("http")
        ? logoUrl
        : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${logoUrl}`
      : null;

  const showStickyLockCta = validityNotStarted && (showPaystack || showManualUpload);

  return (
    <main
      className={cn(
        "min-h-screen bg-slate-100 flex flex-col items-center py-6 sm:py-10 px-4 font-sans pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]",
        showStickyLockCta && "pb-28 md:pb-[max(2rem,env(safe-area-inset-bottom))]",
      )}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden">
        {/* Brand header — PegTag or merchant color */}
        <div
          className="relative pt-8 pb-8 px-6 sm:pt-10 sm:pb-10 sm:px-10 text-white"
          style={{ backgroundColor: brandColor }}
        >
          <div
            className={cn(
              "absolute top-5 right-5 shrink-0 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 z-10",
              "bg-white/20",
            )}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap tabular-nums text-white">{isExpired ? "EXPIRED" : validityNotStarted ? "Ready" : timeLeft}</span>
          </div>
          <div className="flex flex-col items-center w-full space-y-2 text-center">
            {hasBranding && logoFullUrl && (
              <img
                src={logoFullUrl}
                alt={merchant.business_name || "Logo"}
                className="h-10 w-auto max-w-[100px] object-contain opacity-95 shrink-0 mx-auto mb-3"
              />
            )}
            {!hasBranding && (
              <div className="mb-3 opacity-95">
                <PegTagLogo theme="dark" size="md" />
              </div>
            )}
            <p className="text-[10px] font-bold uppercase tracking-widest break-words max-w-full text-white/90">
              {merchant.business_name ? `${merchant.business_name} · ${(tagRow as { product_name?: string })?.product_name ?? "Item"}` : (tagRow as { product_name?: string })?.product_name ?? "Item"}
            </p>
            {hasQuantityTiers && validityNotStarted && (
              <div className="flex items-center justify-center gap-2 mt-3">
                <Label className="text-white/90 text-[10px] font-semibold uppercase">Qty</Label>
                <Input
                  type="number"
                  min={1}
                  value={displayQuantity}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v >= 1) setDisplayQuantity(v);
                  }}
                  onBlur={() => {
                    if (displayQuantity >= 1) handleQuantityChange(displayQuantity);
                  }}
                  disabled={isUpdatingQuantity}
                  className="w-20 h-11 text-center font-bold bg-white/20 text-white border-white/30 rounded-lg text-base min-h-[44px]"
                />
                {isUpdatingQuantity && <Loader2 className="w-4 h-4 animate-spin text-white/80" />}
              </div>
            )}
            <h1 className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight font-sans w-full text-white">
              {formatNaira(hasQuantityTiers ? displayFinalPrice : lockData.final_price)}
            </h1>
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-white/80">
              <Receipt className="w-3.5 h-3.5 shrink-0" />
              {lockData.includes_vat ? "VAT inclusive" : "VAT exclusive"}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[10px] font-medium text-white/85">
              {!hasBranding && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white/15 text-white/90 font-semibold uppercase tracking-widest">
                  PegTag
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                Trust {lockData.trust_score_snapshot != null ? Math.round(Number(lockData.trust_score_snapshot)) : "—"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono tabular-nums bg-white/20">
                ₦{(lockData.fx_rate_snapshot ?? 0).toLocaleString()} FX
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono bg-white/20">
                <Tag className="w-3.5 h-3.5 shrink-0" />
                #{lockData.id.split("-").pop()}
              </span>
            </div>
          </div>
        </div>

        {/* Bank details — only for manual tags, shown after buyer clicks "Lock and pay" */}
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
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-center mb-1">
            {validityNotStarted
              ? "Start payment"
              : showPaystack && showManualUpload
                ? "Payment method"
                : showPaystack
                  ? "Online payment"
                  : "Bank transfer"}
          </p>
          {validityNotStarted && (
            <p className="text-[11px] text-slate-600 text-center mb-3 px-2">
              This price may be updated if the exchange rate moves against the merchant before you lock. This protects the merchant&apos;s profit margin and replacement cost (ability to restock). <strong>Lock and pay</strong> to secure this price <strong>NOW</strong> for your payment window.
            </p>
          )}
          <p className="text-[11px] text-slate-500 text-center mb-4">
            Pay the exact amount; if paying by transfer, upload your receipt so the merchant can confirm quickly.
          </p>
          <p className="text-[10px] text-slate-400 text-center mb-4">
            Uploading fake receipts or claiming you paid when you haven&apos;t will hurt your standing; merchants are protected.
          </p>

          <div className="space-y-5 min-h-0">
            {validityNotStarted && (showPaystack || showManualUpload) && (
              <div className="space-y-4">
                {priceNegotiable && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="w-4 h-4 text-slate-600 shrink-0" />
                      <p className="text-xs font-bold uppercase text-slate-600 tracking-widest">Negotiate price</p>
                    </div>
                    {negotiationStatus === "rejected" && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 mb-3">
                        <p className="text-sm text-amber-800 font-medium">
                          The merchant declined your offer. You can propose again or lock at the current price.
                        </p>
                        <button
                          type="button"
                          onClick={() => setNegotiationStatus(null)}
                          className="text-xs font-semibold text-amber-700 mt-1 hover:underline"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                    {negotiationStatus === "pending" ? (
                      <div className="space-y-3">
                        <p className="text-sm text-slate-600 font-medium">
                          Negotiation sent. Check below for the merchant&apos;s response.
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            setIsCheckingResponse(true);
                            try {
                              const result = await getNegotiationStatusAction(lockData.id);
                              if (result.status === "ACCEPTED") {
                                toast.success("Price updated! Refreshing…");
                                router.refresh();
                              } else if (result.status === "REJECTED") {
                                setNegotiationStatus("rejected");
                                toast.info("The merchant declined your offer.");
                              } else if (result.status === "PENDING") {
                                toast.info("Still waiting. The merchant hasn't responded yet.");
                              } else {
                                toast.info("Couldn't find negotiation status. Refresh the page.");
                                setNegotiationStatus(null);
                              }
                            } catch {
                              toast.error("Couldn't check. Try again.");
                            } finally {
                              setIsCheckingResponse(false);
                            }
                          }}
                          disabled={isCheckingResponse}
                          className="w-full"
                        >
                          {isCheckingResponse ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            "Check for response"
                          )}
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="negotiation-email" className="text-xs font-medium text-slate-600">
                            Your email (we&apos;ll notify you when the merchant responds)
                          </Label>
                          <Input
                            id="negotiation-email"
                            type="email"
                            inputMode="email"
                            placeholder="you@example.com"
                            value={negotiationEmail}
                            onChange={(e) => setNegotiationEmail(e.target.value)}
                            className="text-sm h-10"
                          />
                        </div>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">₦</span>
                            <Input
                              type="text"
                              inputMode="numeric"
                              placeholder="Your offer"
                              value={negotiationProposedPrice}
                              onChange={(e) => {
                                const v = e.target.value.replace(/[^\d]/g, "");
                                if (!v) {
                                  setNegotiationProposedPrice("");
                                  return;
                                }
                                const num = parseInt(v, 10);
                                setNegotiationProposedPrice(isNaN(num) ? "" : num.toLocaleString("en-NG"));
                              }}
                              className="pl-8 h-11 font-semibold"
                            />
                          </div>
                          <Button
                            onClick={handleSubmitNegotiation}
                            disabled={isSubmittingNegotiation || !negotiationProposedPrice.trim() || !negotiationEmail.trim() || needsBuyerCaptcha}
                            variant="outline"
                            className="shrink-0 h-11 border-slate-300"
                          >
                            {isSubmittingNegotiation ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send"}
                          </Button>
                        </div>
                        <Input
                          type="text"
                          placeholder="Optional note to merchant"
                          value={negotiationNote}
                          onChange={(e) => setNegotiationNote(e.target.value)}
                          maxLength={500}
                          className="text-sm h-10"
                        />
                      </>
                    )}
                  </div>
                )}
                <p className="text-sm text-slate-500 text-center leading-relaxed">
                  {showManualUpload
                    ? `Click below to start your ${lockData.validity_minutes ?? "X"}-minute payment window. Account details will appear above. Transfer, then upload your receipt.`
                    : `Click below to start your ${lockData.validity_minutes ?? "X"}-minute payment window. Complete payment before time runs out.`}
                </p>
                <Button
                  onClick={() => setShowLockConfirm(true)}
                  disabled={isStartingValidity || needsBuyerCaptcha}
                  className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl"
                >
                  {isStartingValidity ? <Loader2 className="w-5 h-5 animate-spin" /> : <Clock className="w-5 h-5 shrink-0" />}
                  <span className="ml-2">Lock price for {lockData.validity_minutes ?? "X"} min</span>
                </Button>
                <AlertDialog
                  open={showLockConfirm}
                  onOpenChange={(open) => {
                    if (!open && isStartingValidity) return; // Don't close while locking
                    setShowLockConfirm(open);
                  }}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Lock and pay?</AlertDialogTitle>
                      <AlertDialogDescription>
                        You&apos;re about to start your {lockData.validity_minutes ?? "X"}-minute payment window at {formatNaira(hasQuantityTiers ? displayFinalPrice : lockData.final_price)}.
                        {showManualUpload
                          ? " Account details will appear and you must transfer within the window, then upload your receipt."
                          : " Complete payment before time runs out."}
                        Are you sure you want to proceed?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async (e) => {
                          e.preventDefault();
                          const ok = await handleStartValidity();
                          if (ok) setShowLockConfirm(false);
                        }}
                        disabled={isStartingValidity}
                        className="bg-amber-600 hover:bg-amber-700"
                      >
                        {isStartingValidity ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Yes, lock and pay"
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
            {/* Paystack — only for Paystack tags, shown after buyer clicks "Lock and pay" */}
            {!validityNotStarted && showPaystack && (
              <PaystackPaymentButton
                lockId={lockData.id}
                amount={Math.round(Number(hasQuantityTiers ? displayFinalPrice : lockData.final_price) * 100)}
                publicKey={(merchant.paystack_public_key || "").trim()}
                disabled={isExpired || needsBuyerCaptcha || isVerifyingPayment}
                isVerifying={isVerifyingPayment}
                onSuccess={handlePaystackSuccess}
                onClose={handlePaystackClose}
              />
            )}
            {expectsPaystackButNotConnected && !showManualUpload && (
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
                      <p className="text-sm text-slate-500 leading-relaxed">Transfer to the account above, then confirm you have paid and upload your receipt.</p>
                    )}
                    <label className="flex items-start gap-3 cursor-pointer group mt-3 mb-3">
                      <input
                        type="checkbox"
                        checked={buyerConfirmedPaid}
                        onChange={(e) => setBuyerConfirmedPaid(e.target.checked)}
                        disabled={!canUploadProof || isUploading}
                        className="mt-1 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                      />
                      <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">
                        I have paid the merchant (transfer made to the account above)
                      </span>
                    </label>
                    <input
                      type="file"
                      id="proof-upload"
                      accept="image/*,.pdf"
                      onChange={handleFileUpload}
                      disabled={!canUploadProof || isUploading || needsBuyerCaptcha || !buyerConfirmedPaid}
                      className="hidden"
                    />
                    <Label htmlFor="proof-upload">
                      <div
                        className={cn(
                          "w-full h-14 rounded-xl flex items-center justify-center gap-2 border-2 border-slate-200 font-bold cursor-pointer transition-colors",
                          !canUploadProof || needsBuyerCaptcha || !buyerConfirmedPaid
                            ? "opacity-50 pointer-events-none"
                            : "hover:bg-slate-50 hover:border-slate-300",
                        )}
                      >
                        {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
                        {isUploading ? "Securing proof..." : "Upload receipt"}
                      </div>
                    </Label>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Use a different image each time — the same file cannot be used twice. On phone: tap to choose a photo or take a picture.
                    </p>
                    <div className="pt-2 border-t border-slate-100 mt-4">
                      <p className="text-xs text-slate-500 mb-2">Receipt upload not working or don&apos;t have it yet?</p>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full font-medium rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50"
                        disabled={!buyerConfirmedPaid || isClaimingPaid}
                        onClick={async () => {
                          setIsClaimingPaid(true);
                          try {
                            const result = await claimManualPaidAction(lockData.id);
                            if (result.success) {
                              setCurrentStatus("PENDING_VERIFICATION");
                              setShowDonePayingView(true);
                            } else {
                              toast.error(result.message);
                            }
                          } catch {
                            toast.error("Something went wrong. Please try again.");
                          } finally {
                            setIsClaimingPaid(false);
                          }
                        }}
                      >
                        {isClaimingPaid ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Recording…
                          </>
                        ) : (
                          "I've paid, close window"
                        )}
                      </Button>
                    </div>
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

      {/* Phase 6 mobile: sticky Lock & pay CTA — thumb-reachable on scroll */}
      {showStickyLockCta && (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 px-4 py-3 bg-white/95 backdrop-blur-sm border-t border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
          aria-label="Lock and pay"
        >
          <Button
            onClick={() => setShowLockConfirm(true)}
            disabled={isStartingValidity || needsBuyerCaptcha}
            className="w-full h-14 min-touch bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-base"
          >
            {isStartingValidity ? <Loader2 className="w-5 h-5 animate-spin" /> : <Clock className="w-5 h-5 shrink-0" />}
            <span className="ml-2">Lock price for {lockData.validity_minutes ?? "X"} min</span>
          </Button>
        </div>
      )}
    </main>
  );
}
