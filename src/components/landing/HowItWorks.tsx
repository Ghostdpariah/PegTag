"use client";
import { motion } from "framer-motion";
import { QrCode, Lock, CreditCard, ShieldCheck } from "lucide-react";

const steps = [
  {
    icon: QrCode,
    title: "Create a Tag",
    description:
      "Enter your product cost in any currency. Our Oracle engine calculates the real-time Naira price with your margin built in.",
    step: "01",
  },
  {
    icon: Lock,
    title: "Lock the Price",
    description:
      "The FX rate and final price are locked as an immutable snapshot. A QR-verified price tag is generated instantly.",
    step: "02",
  },
  {
    icon: CreditCard,
    title: "Buyer Pays",
    description:
      "Share the tag via WhatsApp. Buyers scan, see the verified price, and pay via Paystack or manual transfer.",
    step: "03",
  },
  {
    icon: ShieldCheck,
    title: "Auto-Verified",
    description:
      "Paystack webhooks confirm payment instantly. Manual proofs go through our Trust & Integrity engine.",
    step: "04",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 md:py-32 bg-secondary/50">
      <div className="container mx-auto px-4 md:px-6">
        {/* Optimized Header Animation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center mb-16"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            How It Works
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            Four Steps to Price Certainty
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.7,
                delay: i * 0.15, // ✅ Optimized: Slightly longer stagger for visual clarity
                ease: [0.21, 0.47, 0.32, 0.98], // ✅ Elite: Custom cubic-bezier for "snappy" entrance
              }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }} // ✅ Enhanced: Interactive hover
              className="relative bg-card rounded-3xl p-8 border border-border shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300 group cursor-default"
            >
              {/* Animated Step Number */}
              <span className="text-6xl font-black text-primary/10 absolute top-4 right-6 select-none group-hover:text-primary/30 transition-colors duration-500">
                {step.step}
              </span>

              <div className="w-12 h-12 rounded-2xl bg-brand-muted flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500">
                <step.icon className="w-6 h-6 text-primary" />
              </div>

              <h3 className="text-lg font-black uppercase tracking-tight text-foreground mb-2">
                {step.title}
              </h3>

              <p className="text-sm text-muted-foreground leading-relaxed">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
