"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Crown, ShieldCheck, Database, PackageOpen } from "lucide-react";
import { usePaystackPayment } from "react-paystack";
import { toast } from "sonner";
import { verifyPaymentAction } from "@/app/actions"; // ✅ Server Verification

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
}

export function UpgradeModal({
  isOpen,
  onClose,
  userEmail,
}: UpgradeModalProps) {
  const config = {
    reference: new Date().getTime().toString(),
    email: userEmail || "customer@pegtag.com.ng",
    amount: 3000 * 100, // 3000 Naira
    publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY as string,
  };

  const initializePayment = usePaystackPayment(config);

  // ✅ SECURE SUCCESS HANDLER
  const onSuccess = async (reference: any) => {
    // 1. Show loading state
    const toastId = toast.loading("Verifying payment...");

    try {
      // 2. Verify with Server
      const result = await verifyPaymentAction(reference.reference);

      // 3. Handle Result
      if (result.success) {
        toast.dismiss(toastId);
        toast.success("Payment successful! 50 Tags added. 🚀");
        // We don't need to close here because we closed it before opening Paystack
      } else {
        toast.dismiss(toastId);
        toast.error("Verification failed: " + result.message);
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error("System error during verification.");
      console.error(err);
    }
  };

  const onClosePayment = () => {
    toast.info("Payment cancelled.");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 rounded-3xl shadow-2xl">
        {/* 🎨 HEADER */}
        <div className="bg-slate-900 p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4">
            <PackageOpen className="h-32 w-32 text-orange-500" />
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <div className="bg-slate-800 p-3 rounded-full mb-4 ring-4 ring-slate-800/50">
              <Crown className="h-8 w-8 text-orange-500 fill-orange-500" />
            </div>
            <DialogTitle className="text-2xl font-black text-white uppercase tracking-tight">
              Top Up Inventory
            </DialogTitle>
            <p className="text-slate-400 text-sm font-medium mt-2">
              Increase your capacity instantly.
            </p>
          </div>
        </div>

        {/* 📝 BODY */}
        <div className="p-8 bg-white space-y-6">
          <div className="space-y-4">
            {/* Feature 1 */}
            <div className="flex items-start gap-4">
              <div className="bg-orange-100 p-1.5 rounded-full shrink-0 mt-0.5">
                <Database className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  50 Tag Capacity
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Add space for 50 more active price tags to your account.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex items-start gap-4">
              <div className="bg-orange-100 p-1.5 rounded-full shrink-0 mt-0.5">
                <ShieldCheck className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  One-Time Payment
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  No monthly fees. Pay once, use the tags until you delete them.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex items-start gap-4">
              <div className="bg-orange-100 p-1.5 rounded-full shrink-0 mt-0.5">
                <Check className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Priority Support
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Direct WhatsApp access to our merchant success team.
                </p>
              </div>
            </div>
          </div>

          {/* 💰 BUTTON WITH FIX */}
          <div className="pt-2">
            <Button
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold h-14 text-lg rounded-xl shadow-lg shadow-orange-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
              onClick={() => {
                // 🛑 CRITICAL FIX: Close modal first to prevent Focus Trap
                onClose();

                // Wait 150ms for modal to vanish, then open Paystack
                setTimeout(() => {
                  initializePayment({ onSuccess, onClose: onClosePayment });
                }, 150);
              }}
            >
              <span className="flex items-center gap-2">
                Buy 50 Tags for ₦3,000
              </span>
            </Button>
            <p className="text-center text-[10px] text-slate-400 mt-4 font-medium uppercase tracking-wide">
              Secure Payment via Paystack • No Expiry
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
