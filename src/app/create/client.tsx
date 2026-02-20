"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator } from "@/components/Calculator";
import { type SubscriptionTier } from "@/lib/tiers";
import dynamic from "next/dynamic";

// Dynamic import prevents hydration errors and keeps the initial load fast
const UpgradeModal = dynamic(
  () => import("@/components/UpgradeModal").then((mod) => mod.UpgradeModal),
  { ssr: false },
);

interface CreateClientProps {
  tier: SubscriptionTier;
  userEmail: string;
  brandColor?: string;
  customLogo?: string | null;
  businessName?: string | null;
  hasBankDetails?: boolean;
  paystackConfigured?: boolean;
  currentBank?: {
    bank_name?: string | null;
    bank_account_number?: string | null;
    bank_account_name?: string | null;
  };
}

export default function CreateClient({
  tier,
  userEmail,
  brandColor = "#ea580c",
  customLogo = null,
  businessName = null,
  hasBankDetails = true,
  paystackConfigured = false,
  currentBank = {},
}: CreateClientProps) {
  const router = useRouter();
  const [showUpgrade, setShowUpgrade] = useState(false);

  return (
    <>
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        userEmail={userEmail}
      />

      <Calculator
        merchantTier={tier}
        onUpgradeTrigger={() => setShowUpgrade(true)}
        onSessionExpired={() => router.push("/auth")}
        customLogo={customLogo}
        customColor={brandColor}
        businessName={businessName}
        hasBankDetails={hasBankDetails}
        paystackConfigured={paystackConfigured}
        currentBank={currentBank}
        onBankDetailsSaved={() => router.refresh()}
        onOpenSettings={() => router.push("/settings")}
      />
    </>
  );
}
