"use client"; // ✅ CTO FIX: Explicitly marks this as a Client Component to enable Framer Motion

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Shield, Tag, Zap, ArrowRight } from "lucide-react";
import Link from "next/link";
import { PegTagCard } from "@/components/PegTagCard";
import { PEGTAG_BRAND_COLOR } from "@/lib/brand";

const HERO_COPY = {
  default: {
    headline: { line1: "Trade Like a", line2: "Professional" },
    subtitle:
      "Our calculator and formula secure your replacement cost, support your profit model, and protect your profit margin from exchange rate volatility; optional negotiation keeps you in control. Analytics help you make better business decisions and scale. Share one link—valid until the buyer pays—no chasing. Built for serious merchants.",
    trust: [
      { icon: Shield, text: "Trust & Integrity" },
      { icon: Zap, text: "Verified Price Tags" },
      { icon: Tag, text: "Analytics & Reporting" },
    ],
  },
  fx: {
    headline: { line1: "The rate moves.", line2: "Your profit margin doesn't have to." },
    subtitle:
      "You buy abroad and sell in Nigeria. Every rate move makes pricing difficult and threatens your profit margin. Create a tag—our infrastructure protects your price from exchange rate volatility, helps you deal professionally, and protects your replacement cost so you can restock.",
    trust: [
      { icon: Shield, text: "Protected From Volatility" },
      { icon: Zap, text: "One Link, Price Under Control" },
      { icon: Tag, text: "Your Profit Margin, Protected" },
    ],
  },
} as const;

export function HeroSection({ variant = "default" }: { variant?: "default" | "fx" }) {
  const copy = HERO_COPY[variant];
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Background Decorators */}
      <div className="absolute inset-0 bg-dot-pattern opacity-60" />
      <div className="absolute top-20 right-[10%] w-[500px] h-[500px] rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute bottom-20 left-[10%] w-[400px] h-[400px] rounded-full bg-primary/3 blur-3xl" />

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8 pb-4">
          {/* Animated Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 mx-auto"
          >
            <div className="w-2 h-2 " />
          </motion.div>

          {/* Animated Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter text-foreground"
          >
            <span className="leading-[0.9] block">{copy.headline.line1}</span>
            <span className="text-gradient-brand block mt-2 md:mt-4 leading-[1.2] pb-2 md:pb-3">{copy.headline.line2}</span>
          </motion.h1>

          {/* Animated Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            {copy.subtitle}
          </motion.p>

          {/* Animated CTA Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/auth" className="w-full sm:w-auto">
              <Button
                variant="default"
                className="w-full h-14 px-10 text-lg rounded-2xl font-bold bg-orange-600 text-white 
                transition-all duration-300 
                hover:bg-orange-700 hover:scale-105 hover:shadow-xl hover:shadow-orange-500/25 
                active:scale-95 cursor-pointer"
              >
                Use for Free <ArrowRight className="ml-2 !size-5" />
              </Button>
            </Link>

            <Link href="/how-it-works" className="w-full sm:w-auto">
              <Button
                variant="outline"
                className="w-full h-14 px-10 text-lg rounded-2xl font-bold border-2 
                transition-all duration-300 
                hover:bg-slate-100 hover:text-slate-900 hover:border-slate-900 
                active:scale-95 cursor-pointer transition-all duration-200"
              >
                See How It Works
              </Button>
            </Link>
          </motion.div>

          {/* Trust signals */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-4"
          >
            {copy.trust.map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-1.5 text-muted-foreground"
              >
                <Icon className="w-3.5 h-3.5 text-primary" />
                {/* ✅ Removed 'hidden sm:inline' so text shows on all screens */}
                <span className="text-[10px] font-bold uppercase tracking-widest">
                  {text}
                </span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Floating tag preview — uses real PegTagCard for consistent "new feel" */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-16 max-w-sm mx-auto animate-float"
        >
          <PegTagCard
            verifyBaseUrl={process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io"}
            tag={{
              id: "LOCK-DEMO",
              tagId: "TAG-DEMO",
              productName: "iPhone 15 Pro Max",
              finalPrice: 2232100,
              costInput: 1199,
              margin: 15,
              pegCurrency: "USD",
              protectionMode: "protected",
              validUntil: new Date(Date.now() + 18 * 60 * 1000).toISOString(),
              validityMinutes: 20,
              createdAt: new Date().toISOString(),
              riskScoreSnapshot: 10,
              fxRateSnapshot: 1620,
              trustScoreSnapshot: 92,
              includesVat: true,
              useBrandedTag: false,
              viewCount: 12,
            }}
            merchantTier="free"
            customColor={PEGTAG_BRAND_COLOR}
            useBrandedTag={false}
            className="shadow-2xl shadow-primary/10"
            hideCopyLink
          />
        </motion.div>
      </div>
    </section>
  );
}
