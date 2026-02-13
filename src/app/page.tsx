// src/app/page.tsx
import { Metadata } from "next";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";

// 1. Metadata API for SEO Optimization
export const metadata: Metadata = {
  title: "PegTag | Financial Infrastructure for Social Commerce",
  description:
    "Secure, immutable price locks and behavioral vetting for high-volatility markets.",
};

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* 2. Semantic Main tag for accessibility and SEO */}
      <main className="flex-grow">
        <HeroSection />
        <HowItWorks />
        <FeaturesSection />
        <PricingSection />
        <CTASection />
      </main>

      <Footer />
    </div>
  );
}
