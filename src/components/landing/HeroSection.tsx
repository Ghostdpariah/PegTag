"use client"; // ✅ CTO FIX: Explicitly marks this as a Client Component to enable Framer Motion

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Shield, Tag, Zap, ArrowRight, QrCode } from "lucide-react";
import Link from "next/link";

export function HeroSection() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-16">
      {/* Background Decorators */}
      <div className="absolute inset-0 bg-dot-pattern opacity-60" />
      <div className="absolute top-20 right-[10%] w-[500px] h-[500px] rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute bottom-20 left-[10%] w-[400px] h-[400px] rounded-full bg-primary/3 blur-3xl" />

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Animated Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 mx-auto"
          >
            <div className="w-2 h-2 " />
            {/* <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Live Infrastructure
            </span> */}
          </motion.div>

          {/* Animated Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-[0.9] text-foreground"
          >
            The Inflation-Proof
            <br />
            <span className="text-gradient-brand">Price Tag</span>
          </motion.h1>

          {/* Animated Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            Lock your prices to live FX rates. Generate QR-verified price tags
            that protect both you and your buyers from currency volatility.
          </motion.p>

          {/* Animated CTA Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            {/* Primary Action */}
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

            {/* Secondary Action - ✅ FIXED: Now routes to dedicated /how-it-works page */}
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
          {/* Trust signals */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            // ✅ Added flex-wrap and adjusted gap for better mobile fit
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-4"
          >
            {[
              { icon: Shield, text: "Anti-Griefing Protection" },
              { icon: Zap, text: "Instant Paystack Verification" },
              { icon: Tag, text: "Immutable Price Locks" },
            ].map(({ icon: Icon, text }) => (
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

        {/* Floating card preview */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-16 max-w-sm mx-auto"
        >
          <div className="bg-card rounded-3xl overflow-hidden border border-border shadow-2xl shadow-primary/10 animate-float">
            {/* Card header */}
            <div className="bg-primary p-5 flex justify-between items-start">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-primary-foreground/70">
                  <Tag className="w-3 h-3" />
                  <span className="text-[9px] font-black uppercase tracking-widest">
                    PegTag
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[10px] font-mono font-bold tracking-widest text-white/90">
                  A7K9X2
                </div>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black uppercase text-primary-foreground/70 tracking-widest">
                  Locked Rate
                </p>
                <p className="text-lg font-bold tabular-nums leading-tight text-white">
                  ₦1,620
                </p>
              </div>
            </div>

            {/* Card body */}
            <div className="p-6 space-y-4 text-left">
              <div>
                <h3 className="text-xl font-black text-foreground uppercase leading-none">
                  iPhone 15 Pro Max
                </h3>
                <p className="text-xs font-bold text-muted-foreground mt-1.5 uppercase tracking-wide">
                  Input: $1,199
                </p>
              </div>
              <div className="py-3 border-y border-dashed border-border flex justify-between items-baseline">
                <span className="text-xs font-black uppercase text-muted-foreground tracking-widest">
                  Final Price
                </span>
                <span className="text-3xl font-black text-primary tracking-tighter">
                  ₦2,232,100
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/5 text-[10px] font-black uppercase tracking-widest text-emerald-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  18:42 left
                </div>
                <div className="flex items-center gap-1.5 text-emerald-600">
                  <Shield className="h-4 w-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest">
                    Auto-Pegged
                  </span>
                </div>
              </div>
              {/* QR Code Section */}
              <div className="flex flex-col items-center gap-1.5 pt-2 border-t border-dashed border-border">
                <QrCode
                  className="w-14 h-14 text-primary/80"
                  strokeWidth={1.5}
                />
                <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                  Scan to Verify
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
