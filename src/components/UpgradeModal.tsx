// src/components/UpgradeModal.tsx
// PAYMENT ARCHITECTURE: Subscription only — uses PLATFORM Paystack. Lock payments use merchant keys.
// @see PAYMENT_ARCHITECTURE.md
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PricingTable } from "@/components/PricingTable";
import { usePaystackPayment } from "react-paystack";
import { toast } from "sonner";
import { verifySubscriptionUpgradeAction } from "@/app/actions/upgrade";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { isLockPaymentReference } from "@/lib/payment-architecture";
import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";

/** Subscription ref format: SUB-{timestamp}. Must never match lock ID (LOCK-*). */
function generateSubscriptionReference(): string {
  const ref = `SUB-${Date.now()}`;
  if (process.env.NODE_ENV === "development" && isLockPaymentReference(ref)) {
    throw new Error("Subscription reference must not match lock pattern");
  }
  return ref;
}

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
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(
    null,
  );

  const paystackPublicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim();
  const canUsePaystack = !!paystackPublicKey;

  // Platform Paystack — subscription payments only (NOT for lock/tag payments)
  const getPaystackConfig = (tierKey: SubscriptionTier) => {
    const tier = PRICING_TIERS[tierKey];
    return {
      reference: generateSubscriptionReference(),
      email: userEmail || "merchant@pegtag.io",
      amount: tier.price * 100, // Amount in Kobo
      publicKey: paystackPublicKey ?? "",
      metadata: {
        custom_fields: [
          {
            display_name: "Subscription Tier",
            variable_name: "tier",
            value: tier.name,
          },
        ],
      },
    };
  };

  // Triggered when user clicks a button in the Pricing Table
  const handleTierSelect = (tierKey: string) => {
    const key = tierKey as SubscriptionTier;

    // 1. Handle Business / Contact Sales
    if (key === "business") {
      window.open(
        "mailto:sales@pegtag.io?subject=PegTag%20Business%20Inquiry",
        "_blank",
      );
      return;
    }

    // 2. Handle Free (Already Active)
    if (key === "free") {
      toast.info("You are currently on the Free Plan.");
      return;
    }

    // 3. Handle Paid Tiers (Starter / Growth)
    if (!canUsePaystack) {
      toast.error("Upgrade temporarily unavailable. Please contact support@pegtag.io");
      return;
    }
    setSelectedTier(key);
  };

  // Paystack Hook Wrapper
  const PaystackTrigger = ({ tierKey }: { tierKey: SubscriptionTier }) => {
    const router = useRouter();
    const config = getPaystackConfig(tierKey);
    const initializePayment = usePaystackPayment(config);

    const onSuccess = async (reference: any) => {
      const toastId = toast.loading(
        `Activating ${PRICING_TIERS[tierKey].name} Plan...`,
      );
      try {
        const result = await verifySubscriptionUpgradeAction(
          reference.reference,
          tierKey,
        );
        if (result.success) {
          toast.dismiss(toastId);
          toast.success(`Success! Upgraded to ${PRICING_TIERS[tierKey].name}.`);
          onClose();
          router.refresh();
        } else {
          toast.dismiss(toastId);
          toast.error("Activation failed: " + result.message);
        }
      } catch (err) {
        toast.dismiss(toastId);
        toast.error("Something went wrong. Please try again.");
      }
    };

    const onClosePayment = () => {
      toast.info("Payment cancelled.");
      setSelectedTier(null); // Reset selection
    };

    // Auto-trigger payment when component mounts (since user already clicked "Get Tier")
    useState(() => {
      initializePayment({ onSuccess, onClose: onClosePayment });
    });

    return null;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl p-0 overflow-hidden border border-slate-100 rounded-3xl shadow-2xl shadow-slate-200/50 bg-[#F8FAFC]">
        {/* Header */}
        <div className="bg-slate-900 p-8 text-center">
          <DialogTitle className="text-3xl font-black text-white uppercase tracking-tight">
            Upgrade Your Infrastructure
          </DialogTitle>
          <p className="text-slate-400 text-sm font-medium mt-2">
            Scale your transaction limits and unlock automated integrity.
          </p>
        </div>

        {/* Pricing Table Container */}
        <div className="p-4 sm:p-8 overflow-x-auto">
          <PricingTable onSelectTier={handleTierSelect} />
        </div>

        {/* Footer / Contact */}
        <div className="bg-white p-6 border-t border-slate-200 text-center">
          <Button
            variant="ghost"
            onClick={() => window.open("mailto:support@pegtag.io")}
            className="text-slate-500 hover:text-orange-600 hover:bg-orange-50 text-xs font-bold uppercase tracking-widest gap-2 transition-colors duration-200"
          >
            <Mail className="w-4 h-4" /> Need a Custom Enterprise Solution?
          </Button>
        </div>

        {/* Invisible Payment Trigger */}
        {selectedTier && canUsePaystack && <PaystackTrigger tierKey={selectedTier} />}
      </DialogContent>
    </Dialog>
  );
}
