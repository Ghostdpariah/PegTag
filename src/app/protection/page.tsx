"use client";

import { motion } from "framer-motion";
import {
  ShieldCheck,
  Lock,
  Search,
  Fingerprint,
  Zap,
  Database,
  UserCheck,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ProtectionPage() {
  const sellerProtections = [
    {
      icon: Search,
      title: "Margin Integrity",
      desc: "Our engine aggregates multiple FX sources to calculate a 'True Replacement Rate'. This ensures your capital isn't eroded by market volatility.",
    },
    {
      icon: Lock,
      title: "Lock Finality",
      desc: "Deterministic logic prevents inventory from being reserved without intent. Once a price is locked, the protocol ensures it remains valid until settlement.",
    },
    {
      icon: Fingerprint,
      title: "Verification Ledger",
      desc: "We utilize cryptographic hashing to index transaction evidence. This prevents the reuse of verification data across multiple trades.",
    },
  ];

  const buyerProtections = [
    {
      icon: UserCheck,
      title: "Verified Accountability",
      desc: "Every merchant is measured by a Performance Trust Score. The system automatically restricts high-risk behavior to maintain ecosystem health.",
    },
    {
      icon: Zap,
      title: "Immediate Settlement",
      desc: "Direct integration with payment providers ensures your transaction is logged instantly. The ledger updates the moment your bank confirms the transfer.",
    },
    {
      icon: Database,
      title: "Transparent History",
      desc: "Access a non-tamperable record of your trade. Every transaction is etched with the exact market consensus used at that moment/client.tsx].",
    },
  ];

  return (
    <div className="min-h-screen bg-background pt-24 pb-20">
      <div className="container mx-auto px-4 md:px-6">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 mb-6"
          >
            <ShieldCheck className="w-3 h-3 text-slate-900" />
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">
              Deterministic Trade Infrastructure
            </span>
          </motion.div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6 uppercase leading-[0.9]">
            Trade with <span className="text-orange-600">Certainty</span>.
          </h1>
          <p className="text-lg text-slate-500 font-medium leading-relaxed">
            PegTag provides the infrastructure for verifiable commerce. We use
            cryptographic ledgers and real-time market data to ensure every
            trade is executed with absolute integrity.
          </p>
        </div>

        {/* Side-by-Side Infrastructure Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mb-20">
          {/* Column 1: Merchant Infrastructure */}
          <div className="flex flex-col gap-8 h-full">
            <div className="flex items-center gap-3 px-4 py-2 bg-orange-50 border border-orange-100 rounded-2xl w-fit">
              <div className="w-2 h-2 rounded-full bg-orange-600" />
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-600">
                Merchant Margin Guards
              </h2>
            </div>
            <div className="grid gap-6">
              {sellerProtections.map((p, i) => (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}
                  className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col h-full"
                >
                  <p.icon className="w-8 h-8 text-orange-600 mb-4 shrink-0" />
                  <h3 className="text-lg font-black text-slate-900 mb-2 uppercase tracking-tight">
                    {p.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium flex-grow">
                    {p.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Column 2: Buyer Infrastructure */}
          <div className="flex flex-col gap-8 h-full">
            <div className="flex items-center gap-3 px-4 py-2 bg-emerald-50 border border-emerald-100 rounded-2xl w-fit">
              <div className="w-2 h-2 rounded-full bg-emerald-600" />
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
                Buyer Transaction Rights
              </h2>
            </div>
            <div className="grid gap-6">
              {buyerProtections.map((p, i) => (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}
                  className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col h-full"
                >
                  <p.icon className="w-8 h-8 text-emerald-600 mb-4 shrink-0" />
                  <h3 className="text-lg font-black text-slate-900 mb-2 uppercase tracking-tight">
                    {p.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium flex-grow">
                    {p.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* ✅ LEGAL DISCLAIMER BOX */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto mb-20 p-6 rounded-3xl bg-slate-50 border border-slate-100 flex gap-4 items-start"
        >
          <AlertCircle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-slate-900">
              Infrastructure Disclaimer
            </h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
              PegTag is a technology service provider. We are not a bank,
              financial institution, or licensed currency exchange. The
              'Protection' and 'Integrity' measures described above refer to the
              functional logic of our software protocol, including data
              consensus and immutable record-keeping. PegTag does not hold,
              transmit, or manage user funds; all settlements are processed by
              licensed third-party partners.
            </p>
          </div>
        </motion.div>

        {/* Footer CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center bg-slate-900 rounded-[3rem] p-12 text-white max-w-4xl mx-auto"
        >
          <h2 className="text-2xl font-black uppercase mb-4 tracking-tight">
            Ready to scale your business with code?
          </h2>
          <Link href="/auth">
            <Button
              size="lg"
              className="h-16 px-10 rounded-2xl font-bold bg-orange-600 hover:bg-orange-700 hover:scale-105 shadow-xl shadow-orange-600/20 text-white transition-all duration-200"
            >
              Start Free Trial <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
