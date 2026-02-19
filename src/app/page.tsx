// src/app/page.tsx
import { Metadata } from "next";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { Footer } from "@/components/landing/Footer";

// 1. Metadata API for SEO Optimization
export const metadata: Metadata = {
  title: "PegTag | Trade Like a Professional",
  description:
    "Dynamic profit models for correct pricing and replacement cost. Choose volatility protection, optional negotiation, and professional tags valid until payment. One link—built for serious merchants.",
};

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header comes from SiteHeader in root layout */}
      <main className="flex-grow">
        <HeroSection />
        <HowItWorks />
        <FeaturesSection />
        <PricingSection />
      </main>

      <Footer />
    </div>
  );
}
