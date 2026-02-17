"use client";

import { motion } from "framer-motion";
import { ArrowRight, Calculator, Lock, ScanLine, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function HowItWorksPage() {
  const steps = [
    {
      step: "01",
      icon: Calculator,
      title: "Replacement Cost",
      desc: "Enter your inputs. Our calculator does the rest. Create your verified tag.",
    },
    {
      step: "02",
      icon: Lock,
      title: "Share the Tag",
      desc: "Share tags and look professional. Use branded tags or add the tag to your product images.",
    },
    {
      step: "03",
      icon: ScanLine,
      title: "Buyer Locks & Pays",
      desc: "Buyer opens the link or scans tag, shows payment intent (locks), and pays within lock validity period.",
    },
    {
      step: "04",
      icon: ShieldCheck,
      title: "Verified",
      desc: "Paystack webhooks confirm payment instantly. Manual proofs go through our Trust & Integrity engine.",
    },
  ];

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900 mb-6">
            Price for <span className="text-orange-600">Replacement</span>.
          </h1>
          <p className="text-lg text-slate-500">
            Stop checking the black market rate every hour. Let our
            infrastructure handle it.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative mb-20">
          {/* Connector Line (Desktop only) */}
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-slate-100 -z-10" />

          {steps.map((s, i) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.2 }}
              className="relative bg-white pt-8"
            >
              <div className="w-24 h-24 mx-auto bg-slate-50 rounded-full flex items-center justify-center border-4 border-white shadow-xl mb-8 text-orange-600">
                <s.icon className="w-10 h-10" />
              </div>
              <div className="text-center px-4">
                <span className="text-xs font-black text-slate-300 uppercase tracking-widest mb-2 block">
                  Step {s.step}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mb-3">
                  {s.title}
                </h3>
                <p className="text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center">
          <Link href="/auth">
            <Button
              size="lg"
              className="h-14 px-8 rounded-full font-bold bg-orange-600 hover:bg-orange-700 hover:scale-105 transition-all duration-200"
            >
              Try It Now <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
