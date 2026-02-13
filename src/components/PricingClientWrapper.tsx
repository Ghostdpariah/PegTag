// src/components/PricingClientWrapper.tsx
"use client";

import { useRouter } from "next/navigation";
import { PricingTable } from "@/components/PricingTable";

export function PricingClientWrapper() {
  const router = useRouter();

  const handleTierSelect = (tier: string) => {
    // Direct traffic to login/signup to claim the tier
    router.push(`/auth?intent=tier_select&tier=${tier}`);
  };

  return <PricingTable onSelectTier={handleTierSelect} />;
}
