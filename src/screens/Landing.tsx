"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Clock,
  Share2,
  Zap,
  Wallet,
  Phone,
  Calculator as CalcIcon,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calculator } from "@/components/Calculator";
import { cn } from "@/lib/utils";

interface FeatureItem {
  icon: typeof ShieldCheck;
  title: string;
  description: string;
  className: string;
}

const FEATURES: FeatureItem[] = [
  {
    icon: ShieldCheck,
    // ✅ REBRAND: Aligned with Calculator
    title: "Auto-Peg (FX)",
    description: "Prices update with live market rates.",
    className: "text-green-700 bg-green-50 border-green-100",
  },
  {
    icon: Clock,
    title: "Time-Limited",
    description: "Set strict validity windows (e.g. 1 Hour).",
    className: "text-orange-700 bg-orange-50 border-orange-100",
  },
  {
    icon: Share2,
    title: "Viral Receipts",
    description: "Generate professional digital price tags.",
    className: "text-blue-700 bg-blue-50 border-blue-100",
  },
];

const STEPS = [
  {
    id: "01",
    title: "Enter Cost",
    desc: "Input supplier price.",
    icon: Wallet,
  },
  {
    id: "02",
    title: "Set Margin",
    desc: "Safe Naira price.",
    icon: CalcIcon,
  },
  {
    id: "03",
    title: "Share Tag",
    desc: "Send via WhatsApp.",
    icon: Phone,
  },
];

export default function LandingScreen() {
  const [guestCount, setGuestCount] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem("pegtag_guest_count");
    setGuestCount(stored ? parseInt(stored) : 0);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const remainingCredits =
    guestCount !== null ? Math.max(0, 3 - guestCount) : 3;

  return (
    <div className="container mx-auto px-4 md:px-6 pb-12 pt-2 md:pt-8 overflow-x-hidden">
      {/* --- HERO SECTION --- */}
      <section
        className="relative isolate mb-8 lg:mb-32"
        aria-label="Hero Section"
      >
        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-4 lg:gap-16 items-center">
          {/* 1. TEXT / PITCH */}
          <div className="space-y-4 md:space-y-6 w-full text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-900 text-white rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-200/50 animate-in fade-in slide-in-from-top-2 duration-700">
              <Zap className="h-3 w-3 text-orange-400 fill-orange-400" />
              <span>v1.0 Live</span>
            </div>

            <h1 className="text-[2.2rem] leading-[1.05] lg:text-5xl xl:text-6xl font-black text-slate-900 tracking-tight mx-auto max-w-[15ch] lg:mx-0">
              Stop losing money to <br className="hidden sm:block" />
              <span className="text-orange-600 bg-clip-text">
                Naira volatility.
              </span>
            </h1>

            <p className="text-sm lg:text-lg text-slate-600 font-medium leading-relaxed max-w-xs md:max-w-sm mx-auto lg:mx-0 lg:max-w-lg">
              The replacement cost calculator for Nigerian merchants. Generate
              verifiable price tags that lock your profit.
            </p>

            {/* MOBILE: Scroll Hint + Gradient Mask */}
            <div className="relative lg:hidden w-full">
              <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

              <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory scrollbar-hide justify-start -mx-4 px-4">
                {FEATURES.map((feature) => (
                  <div
                    key={feature.title}
                    className="flex-shrink-0 flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-100 shadow-sm w-[160px] snap-center first:ml-0"
                  >
                    <div
                      className={cn(
                        "p-1.5 rounded-lg shrink-0",
                        feature.className.split(" ")[1],
                      )}
                    >
                      <feature.icon
                        className={cn(
                          "h-3.5 w-3.5",
                          feature.className.split(" ")[0],
                        )}
                      />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-black text-slate-900 leading-none mb-0.5">
                        {feature.title}
                      </p>
                      <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wide">
                        Verified
                      </p>
                    </div>
                  </div>
                ))}
                <div className="w-2 flex-shrink-0" />
              </div>
            </div>

            {/* DESKTOP: Feature Grid */}
            <div className="hidden lg:grid gap-3 pt-6 text-left">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className={cn(
                    "flex items-center gap-3 p-3 bg-white rounded-xl border shadow-sm transition-all hover:scale-[1.01] hover:shadow-md",
                    feature.className,
                  )}
                >
                  <div className="p-1.5 bg-white/60 rounded-lg shrink-0 backdrop-blur-sm">
                    <feature.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {feature.title}
                    </h3>
                    <p className="text-xs opacity-90 leading-snug">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. CALCULATOR SURFACE */}
          <div className="w-full relative z-10 -mx-4 md:mx-0 w-[calc(100%+2rem)] md:w-full">
            <div
              id="calculator-section"
              className="bg-white md:rounded-[32px] shadow-2xl shadow-slate-200/60 border-y md:border border-slate-100 p-3 md:p-6 relative overflow-hidden"
            >
              {/* Header */}
              <div className="mb-3 md:mb-5 flex items-center justify-between relative z-10 px-2 md:px-0">
                <div>
                  <h2 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">
                    Price Lock
                  </h2>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                      Auto-Peg Active
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-colors duration-300",
                      !mounted
                        ? "bg-slate-50 border-slate-100 text-transparent"
                        : "bg-slate-50 border-slate-200 text-slate-600",
                      mounted && remainingCredits === 0
                        ? "border-red-100 bg-red-50 text-red-600"
                        : "",
                    )}
                  >
                    {mounted && <Zap className="h-3 w-3 fill-current" />}
                    {!mounted ? "..." : `${remainingCredits}/3 Free`}
                  </span>
                </div>
              </div>

              <div className="relative z-10">
                <Calculator />
              </div>

              <div className="mt-3 md:mt-4 pt-3 md:pt-4 border-t border-slate-50 text-center relative z-10">
                <p className="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                  <ShieldCheck className="h-3 w-3" />
                  {/* ✅ COMPLIANCE FIX: Replaced Bank-Grade */}
                  Tamper-Proof Verification
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- HOW IT WORKS --- */}
      <section
        id="how-it-works"
        className="py-8 md:py-24 border-t border-slate-200 bg-[#F8FAFC] -mx-4 md:mx-0 px-4 md:px-8 md:rounded-[40px] md:my-12"
        aria-label="How it works"
      >
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-8 md:mb-16 space-y-2 md:space-y-3">
            <h2 className="text-xl md:text-4xl font-black text-slate-900 tracking-tight">
              Protect your margins
            </h2>
            <p className="text-slate-500 text-xs md:text-lg font-medium">
              3 simple steps. Zero volatility.
            </p>
          </div>

          {/* DESKTOP */}
          <div className="hidden md:grid md:grid-cols-[1fr,auto,1fr,auto,1fr] gap-4 items-center">
            {STEPS.map((step, i) => (
              <div key={step.id} className="contents">
                <div className="group relative flex flex-col items-center text-center p-8 bg-white rounded-[24px] border border-slate-100 shadow-xl shadow-slate-100/50 hover:-translate-y-1 transition-transform duration-300">
                  <div className="absolute top-4 right-4 text-[10px] font-black text-slate-200">
                    {step.id}
                  </div>
                  <div className="h-16 w-16 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <step.icon className="h-8 w-8" strokeWidth={2} />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 uppercase mb-3">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-500 font-medium px-2">
                    {step.desc}
                  </p>
                </div>
                {i !== STEPS.length - 1 && (
                  <div className="flex justify-center text-slate-300">
                    <ArrowRight className="h-6 w-6" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* MOBILE: Compact Thread */}
          <div className="md:hidden relative pl-4 space-y-6">
            <div className="absolute top-3 bottom-8 left-[23px] w-0.5 bg-slate-200 z-0" />

            {STEPS.map((step) => (
              <div key={step.id} className="relative z-10 flex gap-4">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 bg-white border border-slate-100 rounded-full flex items-center justify-center shadow-sm relative z-20">
                    <step.icon className="h-4 w-4 text-orange-600" />
                  </div>
                </div>

                <div className="pt-1 w-full">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-0.5">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
