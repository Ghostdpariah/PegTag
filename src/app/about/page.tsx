"use client";

import { motion } from "framer-motion";
import { Shield, TrendingUp, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="container mx-auto px-4 md:px-6">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900"
          >
            We Build <span className="text-orange-600">Stability</span>
            <br />
            In A Volatile World.
          </motion.h1>
          <p className="text-xl text-slate-500 leading-relaxed">
            PegTag is the intelligence layer that sits between Nigerian
            merchants and currency fluctuation. We protect profit margins, not
            deposits.
          </p>
        </div>

        {/* Mission Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          {[
            {
              icon: TrendingUp,
              title: "The Problem",
              desc: "Merchants lose 15-30% of profit annually because the price they sold at yesterday can't replace the stock today.",
            },
            {
              icon: Shield,
              title: "Our Solution",
              desc: "We provide a price protected for the payment window. A 'Peg' that ensures the price on the tag always matches the cost of replacement.",
            },
            {
              icon: Users,
              title: "Who We Are",
              desc: "Engineers and financial architects building the first 'Inflation-Proof' commerce infrastructure for Lagos and Abuja.",
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-slate-50 p-8 rounded-3xl border border-slate-100 hover:border-orange-200 transition-colors"
            >
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm mb-6">
                <item.icon className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">
                {item.title}
              </h3>
              <p className="text-slate-500 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Legal Disclaimer Section (Blueprint Compliance) */}
        <div className="bg-slate-900 text-white rounded-3xl p-8 md:p-12 text-center max-w-4xl mx-auto">
          <h3 className="text-2xl font-bold mb-4">A Note on Compliance</h3>
          <p className="text-slate-400 max-w-2xl mx-auto mb-0">
            PegTag is a technology provider, not a bank. We do not hold funds,
            offer loans, or facilitate cross-border settlements. We strictly
            verify payment events from providers like Paystack to ensure price
            tag validity.
          </p>
        </div>
      </div>
    </div>
  );
}
