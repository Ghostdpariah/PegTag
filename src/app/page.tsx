// src/app/page.tsx
import { Metadata } from "next";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { CalculatorSection } from "@/components/landing/CalculatorSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { Footer } from "@/components/landing/Footer";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";

export const metadata: Metadata = {
  title: "PegTag | Trade Like a Professional",
  description:
    "Our calculator and pricing formula secure replacement cost, support your profit model, and protect you from exchange rate volatility. Optional negotiation, one link valid until payment—built for serious merchants.",
  openGraph: {
    title: "PegTag | Market-Verified Price Tags",
    description:
      "Calculator, protected FX rates, analytics, one link. Secure pricing for volatile markets—built for serious merchants.",
    url: baseUrl,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "PegTag",
  description:
    "Market-verified price tags for volatile markets. Calculator, protected FX rates, analytics, and one shareable link. Built for serious merchants.",
  url: baseUrl,
  applicationCategory: "BusinessApplication",
  offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
};

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="flex-grow">
        <HeroSection />
        <HowItWorks />
        <CalculatorSection />
        <FeaturesSection />
        <PricingSection />
      </main>

      <Footer />
    </div>
  );
}
