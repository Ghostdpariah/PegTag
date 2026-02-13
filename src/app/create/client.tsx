"use client";

import { useState } from "react";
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
}

export default function CreateClient({ tier, userEmail }: CreateClientProps) {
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
      />
    </>
  );
}
