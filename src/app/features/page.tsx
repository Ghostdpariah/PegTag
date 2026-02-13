"use client";

import { motion } from "framer-motion";
import {
  ShieldAlert,
  Zap,
  Globe,
  Lock,
  BarChart3,
  Database,
  ShieldCheck,
} from "lucide-react";

export default function FeaturesPage() {
  const coreFeatures = [
    {
      icon: Globe,
      title: "Consensus Oracle Network",
      desc: "Our engine doesn't rely on a single source. It aggregates data from multiple independent FX providers to create a consensus 'True Rate', filtering out market noise and flash crashes.",
    },
    {
      icon: ShieldAlert,
      title: "Integrity-Based Griefing Protection",
      desc: "An intelligent security layer that monitors intent. High-value locks trigger a dynamic integrity check to prevent malicious inventory tie-ups without capital commitment.",
    },
    {
      icon: Zap,
      title: "Atomic Settlement Verification",
      desc: "Integration with Paystack webhooks ensures payment verification is atomic. Once confirmed, the tag state flips instantly in our ledger, preventing double-verification errors.",
    },
    {
      icon: BarChart3,
      title: "Tiered Intelligence",
      desc: "From basic view counts to complex volatility reports and full CSV data exports, we provide the accounting tools needed to manage a business in a fluctuating economy.",
    },
    {
      icon: Database,
      title: "Immutable Trade Ledger",
      desc: "Every generated tag is etched into a secure, non-tamperable record. You get a perfect audit trail of every replacement value calculated and every naira collected.",
    },
    {
      icon: Lock,
      title: "Circuit-Breaker Protection",
      desc: "A built-in slippage buffer accounts for micro-fluctuations. If market volatility exceeds your safety threshold during checkout, the system auto-pauses to save your margin.",
    },
  ];

  return (
    <div className="min-h-screen bg-background pt-24 pb-20">
      <div className="container mx-auto px-4 md:px-6">
        {/* Header Section */}
        <div className="max-w-3xl mx-auto mb-16">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-100 mb-4"
          >
            <ShieldCheck className="w-3 h-3 text-orange-600" />
            <span className="text-[10px] font-black uppercase tracking-widest text-orange-600">
              Enterprise Grade Infrastructure
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6"
          >
            Built for <span className="text-orange-600">Commerce War</span>.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-slate-500 leading-relaxed"
          >
            Ordinary tools fail during hyper-inflation. We built an arsenal of
            proprietary features designed to protect your net worth and scale
            your operational intelligence.
          </motion.p>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coreFeatures.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="p-8 rounded-[2.5rem] bg-slate-50 border border-slate-100 hover:border-orange-200 hover:shadow-xl hover:shadow-orange-500/5 transition-all group"
            >
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-8 group-hover:bg-orange-600 transition-colors">
                <f.icon className="w-6 h-6 text-slate-900 group-hover:text-white transition-colors" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">
                {f.title}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
