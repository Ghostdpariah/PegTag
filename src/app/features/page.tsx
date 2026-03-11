"use client";

import { motion } from "framer-motion";
import {
  ShieldAlert,
  Globe,
  Lock,
  BarChart3,
  Database,
  ShieldCheck,
  Bell,
  Palette,
  FileText,
  Store,
} from "lucide-react";

export default function FeaturesPage() {
  const coreFeatures = [
    {
      icon: Globe,
      title: "Calculator & pricing formula",
      desc: "Our calculator and pricing formula secure your replacement cost and support your chosen profit model. Multiple FX rate sources feed the formula; you get the right price from the start, and we protect you from exchange rate volatility so your profit margin stays safe.",
    },
    {
      icon: Bell,
      title: "Volatility Proof",
      desc: "We monitor the exchange rate in the background and flag tags whose rate has moved against you, threatening your profit margin. We automatically update prices from your rules, surface a volatility report, and protect your replacement cost and profit margin—even when you’re not paying attention.",
    },
    {
      icon: Store,
      title: "Your Store (Link-in-Bio)",
      desc: "One shareable link for all your items. Set your store slug and short description in settings; buyers see your store name, trust badge, and active tags in one place. Ideal for Instagram bio or any single link you need.",
    },
    {
      icon: ShieldAlert,
      title: "Anti-Griefing System",
      desc: "When a buyer locks a price for a duration, we assess risk. High-value locks trigger a math challenge before the lock completes. Proof-of-payment uploads are hashed so the same proof can’t be reused across locks. Merchant protection built in.",
    },
    {
      icon: ShieldCheck,
      title: "Trust Performance Score",
      desc: "Your standing reflects integrity. Approving proofs and clean Paystack payments improve it; rejecting proofs without cause hurts it. High dispute rates trigger warnings or forced Paystack-only mode.",
    },
    {
      icon: BarChart3,
      title: "Intelligence Dashboard",
      desc: "Trust Score, integrity status, success and dispute rates. Total views, conversion funnel, payment mix, revenue protected, and 30-day trends. When rates move enough to matter, we surface a volatility report.",
    },
    {
      icon: Database,
      title: "Immutable Audit Trail",
      desc: "Every tag is logged through its lifecycle. Records are append-only and tamper-proof. Export a CSV with the full event history for deeper analysis.",
    },
    {
      icon: Lock,
      title: "Margin Protection",
      desc: "When markets move, tags with stale rates show a volatility badge in the dashboard. Refresh or create a new tag; we don’t auto-pause checkout—you stay in control.",
    },
    {
      icon: Palette,
      title: "Brand & Customization",
      desc: "Add your logo, custom colors, and white-label options. Tags can be embedded in product images or shared via QR and link.",
    },
    {
      icon: FileText,
      title: "B2B Tools (Growth)",
      desc: "Generate formal invoices for paid orders, bulk/wholesale pricing with quantity tiers, and VAT/tax settings for FIRS compliance. Growth plan only.",
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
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
