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
  title: "PegTag | The Volatility-Proof Price Tag",
  description:
    "Buy abroad, sell in Nigeria? We protect your price from exchange rate volatility and your replacement cost so you can restock. One link, price under control.",
  openGraph: {
    title: "PegTag | The Volatility-Proof Price Tag",
    description:
      "Buy abroad, sell in Nigeria? We protect your price from exchange rate volatility and your replacement cost so you can restock. One link, price under control.",
    url: baseUrl,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "PegTag",
  description:
    "Price tags for merchants who buy abroad and sell in Nigeria. Protects your price from exchange rate volatility and your replacement cost. One link, price under control.",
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
