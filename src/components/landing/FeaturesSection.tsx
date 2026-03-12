"use client";
import { motion } from "framer-motion";
import {
  Activity,
  Shield,
  TrendingUp,
  BarChart3,
  FileText,
  Bell,
  Store,
} from "lucide-react";

const FEATURES = {
  default: [
    { icon: Bell, title: "Volatility Proof", description: "We monitor the exchange rate in the background and flag tags whose rate has moved against you, threatening your profit margin. We automatically update prices from your rules, surface a volatility report, and protect your replacement cost and profit margin—even when you’re not paying attention." },
    { icon: Activity, title: "Calculator & pricing formula", description: "Our calculator and pricing formula secure your replacement cost and let you choose your profit model. You get the right price every time—and we protect you from exchange rate volatility. One workflow: cost in, safe price out." },
    { icon: Store, title: "Your Store (Link-in-Bio)", description: "One shareable link for all your items. Set your store slug and short description in settings; buyers see your name, trust badge, and active tags in one place. Perfect for Instagram bio or anywhere you need a single link." },
    { icon: Shield, title: "Anti-Griefing System", description: "Risk scoring, CAPTCHA challenges, and duplicate proof detection. Merchant protection built in." },
    { icon: TrendingUp, title: "Trust Performance Score", description: "Integrity and buyer protection at the heart of your standing. Good standing keeps your account in good shape." },
    { icon: BarChart3, title: "Intelligence Dashboard", description: "See what converts, what needs attention, and how you're performing. Trends, payment mix, and revenue protection in one place." },
    { icon: FileText, title: "Immutable Audit Trail", description: "A full trail of events and metrics—from creation and buyer views to payment outcomes and performance. Export it to see what converts, where to improve, and how to make better pricing and growth decisions." },
  ],
  fx: [
    { icon: Bell, title: "Know When the Rate Moves", description: "We alert you when exchange rates shift, and with auto-refresh rules you can let unlocked FX tags update themselves when the rate moves against you. Stop guessing. Stay ahead." },
    { icon: Activity, title: "Your Margin, Not the Rate's", description: "Create a tag and our infrastructure protects your price from exchange rate volatility. Your cost, your margin, your price—volatility doesn't get a vote." },
    { icon: Store, title: "Your Store (Link-in-Bio)", description: "One link for your Instagram bio. Buyers see your store name, short description, trust badge, and all items ready for sale. One URL—no chasing multiple links." },
    { icon: Shield, title: "Anti-Griefing System", description: "Risk scoring, CAPTCHA challenges, and duplicate proof detection. Merchant protection built in." },
    { icon: TrendingUp, title: "Trust Performance Score", description: "Integrity and buyer protection at the heart of your standing. Good standing keeps your account in good shape." },
    { icon: BarChart3, title: "See What Converts", description: "Dashboard with conversion, payment mix, and revenue. Know which products and prices perform—and where you're leaving money on the table." },
    { icon: FileText, title: "Full Audit Trail", description: "From tag creation to payment. Export for accounting and compliance. One source of truth." },
  ],
} as const;

const SECTION_COPY = {
  default: {
    label: "The PegTag Stack",
    title: "Enterprise-Grade Infrastructure",
    subtitle: "Built for trust, revenue, and legal safety. Every layer is designed to protect your business.",
  },
  fx: {
    label: "Why PegTag",
    title: "Built So You Keep Your Margin",
    subtitle: "Rate fixed at tag creation. One link. Buyer pays. No chase, no surprise—just the margin you set.",
  },
} as const;

export function FeaturesSection({ variant = "default" }: { variant?: "default" | "fx" }) {
  const features = FEATURES[variant];
  const section = SECTION_COPY[variant];
  return (
    <section id="features" className="py-20 sm:py-24 md:py-32">
      <div className="container mx-auto px-4 sm:px-5 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            {section.label}
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            {section.title}
          </h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
            {section.subtitle}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="bg-card rounded-3xl p-8 border border-border hover:border-primary/20 hover:shadow-lg transition-all duration-300 group text-center md:text-left"
            >
              <div className="w-12 h-12 rounded-2xl bg-brand-muted flex items-center justify-center mb-5 mx-auto md:mx-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <feature.icon className="w-6 h-6 text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <h3 className="text-base font-black uppercase tracking-tight text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
