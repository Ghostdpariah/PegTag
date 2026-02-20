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
    "Our calculator and pricing formula secure replacement cost, support your profit model, and protect you from exchange rate volatility. Optional negotiation, one link valid until payment—built for serious merchants.",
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
