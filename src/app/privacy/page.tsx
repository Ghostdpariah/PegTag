"use client";

import { motion } from "framer-motion";
import { Eye, Lock, Database, Share2 } from "lucide-react";

export default function PrivacyPage() {
  const sections = [
    {
      title: "Data We Collect",
      icon: Database,
      content:
        "We collect merchant profile data, transaction metadata, and buyer-submitted evidence (receipts). For security, we generate SHA-256 cryptographic hashes of uploaded files to prevent duplicate fraud attempts.",
    },
    {
      title: "Telemetry & Analytics",
      icon: Eye,
      content:
        "We track scan events and user-agent strings to provide merchants with intelligence on customer intent and conversion performance.",
    },
    {
      title: "Security & Encryption",
      icon: Lock,
      content:
        "All data is stored via AES-256 encrypted infrastructure provided by Supabase. Merchant credentials and private API keys are stored in isolated environment variables and never exposed to the client side.",
    },
    {
      title: "Information Sharing",
      icon: Share2,
      content:
        "We do not sell data. Information is only shared with verified payment partners (e.g., Paystack) to facilitate transaction verification or when required by Nigerian regulatory authorities.",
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
            Privacy & Data Ledger
          </h1>
          <p className="text-slate-500 font-medium">
            How we protect your business data and merchant intelligence.
          </p>
        </motion.div>

        <div className="grid gap-8">
          {sections.map((section, i) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="bg-white border border-slate-200 p-8 rounded-[2rem] shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4 mb-4">
                <section.icon className="w-6 h-6 text-orange-600" />
                <h2 className="text-lg font-black text-slate-900 uppercase">
                  {section.title}
                </h2>
              </div>
              <p className="text-slate-600 leading-relaxed">
                {section.content}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
