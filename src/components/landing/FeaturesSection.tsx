"use client";
import { motion } from "framer-motion";
import {
  Activity,
  Shield,
  TrendingUp,
  BarChart3,
  FileText,
  Bell,
} from "lucide-react";

const features = [
  {
    icon: Bell,
    title: "Rate Change Alerts",
    description:
      "We notify you when foreign exchange rates move so you can update your tags and maintain profit margins.",
  },
  {
    icon: Activity,
    title: "Calculator & pricing formula",
    description:
      "Our calculator and pricing formula secure your replacement cost and let you choose your profit model. You get the right price every time—and we protect you from exchange rate volatility. One workflow: cost in, safe price out.",
  },
  {
    icon: Shield,
    title: "Anti-Griefing System",
    description:
      "Risk scoring, CAPTCHA challenges, and duplicate proof detection. Merchant protection built in.",
  },
  {
    icon: TrendingUp,
    title: "Trust Performance Score",
    description:
      "Integrity and buyer protection at the heart of your standing. Good standing keeps your account in good shape.",
  },
  {
    icon: BarChart3,
    title: "Intelligence Dashboard",
    description:
      "See what converts, what needs attention, and how you're performing. Trends, payment mix, and revenue protection in one place.",
  },
  {
    icon: FileText,
    title: "Immutable Audit Trail",
    description:
      "A full trail of events and metrics—from creation and buyer views to payment outcomes and performance. Export it to see what converts, where to improve, and how to make better pricing and growth decisions.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 md:py-32">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            The PegTag Stack
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            Enterprise-Grade Infrastructure
          </h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
            Built for trust, revenue, and legal safety. Every layer is designed
            to protect your business.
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
