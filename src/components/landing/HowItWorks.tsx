"use client";
import { motion } from "framer-motion";
import { QrCode, Share2, CreditCard, ShieldCheck } from "lucide-react";

const STEPS = {
  default: [
    { icon: QrCode, title: "Create a Tag", description: "Enter your inputs. Our calculator does the rest. Create your verified tag.", step: "01" },
    { icon: Share2, title: "Share the Tag", description: "Share tags and look professional. Use branded tags or add the tag to your product images.", step: "02" },
    { icon: CreditCard, title: "Buyer Locks & Pays", description: "Buyer opens the link or scans tag, shows payment intent (locks), and pays within lock validity period.", step: "03" },
    { icon: ShieldCheck, title: "Verified", description: "Paystack webhooks confirm payment instantly. Manual proofs go through our Trust & Integrity engine.", step: "04" },
  ],
  fx: [
    { icon: QrCode, title: "Set Your Price", description: "Enter your cost and profit margin. Our infrastructure reads the live exchange rate and sets a protected price for the current market.", step: "01" },
    { icon: Share2, title: "One Link, Price Under Control", description: "Share the tag. Buyer sees a professional Naira quote, while auto-refresh rules and volatility alerts keep the price aligned with the market.", step: "02" },
    { icon: CreditCard, title: "Buyer Locks & Pays", description: "Buyer opens the link, locks the price (starts their payment window), and pays. They see a clear note that the amount may update until they lock.", step: "03" },
    { icon: ShieldCheck, title: "You Get Paid. Margin Intact.", description: "Payment confirmed. Your profit margin and replacement cost stay protected—even when the exchange rate has been moving.", step: "04" },
  ],
} as const;

const SECTION_COPY = {
  default: { label: "How It Works", title: "Four Steps to Price Certainty" },
  fx: { label: "The Story", title: "From Your Cost to Paid—No Surprises" },
} as const;

export function HowItWorks({ variant = "default" }: { variant?: "default" | "fx" }) {
  const steps = STEPS[variant];
  const section = SECTION_COPY[variant];
  return (
    <section id="how-it-works" className="py-20 sm:py-24 md:py-32 bg-secondary/50">
      <div className="container mx-auto px-4 sm:px-5 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center mb-16"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            {section.label}
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            {section.title}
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
              className="relative bg-card rounded-3xl p-8 border border-border shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300 group cursor-default text-center md:text-left"
            >
              {/* Animated Step Number */}
              <span className="text-6xl font-black text-primary/10 absolute top-4 right-6 select-none group-hover:text-primary/30 transition-colors duration-500">
                {step.step}
              </span>

              <div className="w-12 h-12 rounded-2xl bg-brand-muted flex items-center justify-center mb-5 mx-auto md:mx-0 group-hover:scale-110 transition-transform duration-500">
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
