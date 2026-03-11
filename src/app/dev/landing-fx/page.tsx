// Dev-only: FX-focused landing copy for serious merchants who sell in USD/GBP/EUR, settle in NGN.
// Visit /dev/landing-fx to review. Blocked in production.
"use client";

import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { CalculatorSection } from "@/components/landing/CalculatorSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { Footer } from "@/components/landing/Footer";
import Link from "next/link";

export default function DevLandingFxPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <div className="sticky top-16 z-40 border-b border-amber-200 bg-amber-50/95 px-4 py-2 flex items-center justify-between gap-4">
        <p className="text-sm font-bold text-amber-800">
          🔧 Dev — FX-focused landing (review copy)
        </p>
        <Link href="/dev" className="text-xs text-amber-700 hover:underline shrink-0">
          ← Dev index
        </Link>
      </div>

      <main className="flex-grow">
        <HeroSection variant="fx" />
        <HowItWorks variant="fx" />
        <CalculatorSection variant="fx" />
        <FeaturesSection variant="fx" />
        <PricingSection variant="fx" />
      </main>

      <Footer variant="fx" />
    </div>
  );
}
