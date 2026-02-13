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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { uploadManualProofAction } from "@/app/actions/verify";
import { logScanAction } from "@/app/actions/analytics"; // ✅ Added Analytics Import

export default function VerifyClient({ lockData }: { lockData: any }) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpired, setIsExpired] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(lockData.status);

  const merchant = lockData.merchants;
  const tag = lockData.tags;
  const isRestricted = merchant.integrity_status === "RESTRICTED";

  // ✅ ANALYTICS TRIGGER: Log view on mount
  useEffect(() => {
    if (lockData?.id) {
      logScanAction(lockData.id, navigator.userAgent).catch(console.error);
    }
  }, [lockData.id]);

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

  // Paystack Integration (Simplified)
  const initializePaystack = () => {
    toast.info("Initializing Secure Gateway...");
    // window.PaystackPop.setup({ ... })
  };

  if (currentStatus === "PENDING_VERIFICATION" || currentStatus === "PAID") {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100 animate-in zoom-in-95">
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

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
        {/* Header & Immutables */}
        <div className="p-8 text-center border-b bg-slate-50 relative">
          <div className="absolute top-4 right-4 bg-white border px-3 py-1 rounded-full flex items-center gap-1.5 text-xs font-bold text-slate-600 shadow-sm">
            <Clock className="w-3.5 h-3.5" />
            <span className={isExpired ? "text-red-500" : "text-orange-600"}>
              {isExpired ? "EXPIRED" : timeLeft}
            </span>
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-4 mb-1">
            Locked Price for {tag.product_name}
          </p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">
            {formatNaira(lockData.final_price)}
          </h1>

          <div className="mt-4 inline-flex items-center gap-2 text-[10px] font-mono text-slate-400 bg-white px-3 py-1.5 rounded-lg border">
            <span>FX SNAPSHOT: {lockData.fx_rate_snapshot}</span>
            <span>|</span>
            <span className="text-orange-500">
              ID: {lockData.id.split("-").pop()}
            </span>
          </div>
        </div>

        {/* Payment Fork (Manifesto III.2) */}
        <div className="p-8 space-y-6 bg-white">
          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">
            Select Payment Method
          </h3>

          <div className="space-y-4">
            <Button
              disabled={isExpired}
              onClick={initializePaystack}
              className="w-full h-14 bg-slate-900 hover:bg-black text-white font-bold rounded-xl flex items-center justify-between px-6 shadow-md transition-all active:scale-[0.98]"
            >
              <span className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" /> Paystack (Instant)
              </span>
              <ShieldCheck className="w-5 h-5 text-green-400" />
            </Button>

            {!isRestricted ? (
              <div className="relative">
                <input
                  type="file"
                  id="proof-upload"
                  accept="image/*,.pdf"
                  onChange={handleFileUpload}
                  disabled={isExpired || isUploading}
                  className="hidden"
                />
                <Label htmlFor="proof-upload">
                  <div
                    className={`w-full h-14 font-bold rounded-xl flex items-center justify-between px-6 border-2 border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors ${isExpired ? "opacity-50 pointer-events-none" : ""}`}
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
            ) : (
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
        <div className="bg-slate-50 p-6 border-t border-slate-100 text-center">
          <p className="text-[9px] text-slate-400 font-medium leading-relaxed max-w-xs mx-auto">
            PegTag verifies payment provider events; it does not verify bank
            settlement or hold funds. By proceeding, you agree to our Terms of
            Infrastructure.
          </p>
        </div>
      </div>
    </main>
  );
}
