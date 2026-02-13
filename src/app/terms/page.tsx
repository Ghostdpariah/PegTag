"use client";

import { motion } from "framer-motion";
import { ShieldAlert, Gavel, Scale, Ban } from "lucide-react";

export default function TermsPage() {
  const sections = [
    {
      title: "1. Nature of Service",
      icon: Gavel,
      content:
        "PegTag is a technology infrastructure provider. We facilitate the creation of time-locked price data ('Locks') based on third-party market indicators. PegTag is NOT a bank, a money transmitter, or a payment processor. We do not hold, manage, or settle merchant funds.",
    },
    {
      title: "2. Oracle & Pricing Accuracy",
      icon: Scale,
      content:
        "Our system utilizes a consensus of multiple independent FX sources to calculate 'True Rates'. While we apply safety buffers for slippage protection, PegTag does not guarantee that the locked price will perfectly match every specific liquidity source at the moment of replacement.",
    },
    {
      title: "3. Integrity & Anti-Griefing",
      icon: ShieldAlert,
      content:
        "To protect the ecosystem, we employ automated risk scoring and integrity checks. Merchants acknowledge that high dispute rates or fraudulent proof-of-payment uploads will result in automated status downgrades or account restriction.",
    },
    {
      title: "4. Limitation of Liability",
      icon: Ban,
      content:
        "PegTag shall not be held liable for any business losses, inventory mismanagement, or currency fluctuations occurring outside the specific parameters of a valid, Active Lock. We verify payment provider events (e.g., Paystack webhooks) but do not verify final bank-to-bank settlement/client.tsx].",
    },
  ];

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="text-4xl font-black tracking-tighter text-slate-900 mb-4 uppercase">
            Terms of Infrastructure
          </h1>
          <p className="text-slate-500 font-medium italic">
            Last Updated: February 2026 • Version 1.0 (Manifesto Compliant)
          </p>
        </motion.div>

        <div className="space-y-12">
          {sections.map((section, i) => (
            <motion.section
              key={section.title}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="group"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-orange-600 group-hover:text-white transition-colors">
                  <section.icon className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  {section.title}
                </h2>
              </div>
              <p className="text-slate-600 leading-relaxed pl-11">
                {section.content}
              </p>
            </motion.section>
          ))}
        </div>
      </div>
    </div>
  );
}
