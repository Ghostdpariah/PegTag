"use client";
import { motion } from "framer-motion";
import {
  Activity,
  Shield,
  TrendingUp,
  BarChart3,
  Zap,
  FileText,
  Bell,
} from "lucide-react";

const features = [
  {
    icon: Bell,
    title: "Rate Change Alerts",
    description:
      "We notify you when FX rates move so you can create fresh tags and show accurate prices. Part of FX protection.",
  },
  {
    icon: Activity,
    title: "Live Oracle Engine",
    description:
      "Real-time FX rates with a secret buffer formula. Your prices always reflect the true cost of replacement.",
  },
  {
    icon: Shield,
    title: "Anti-Griefing System",
    description:
      "Risk scoring, CAPTCHA challenges, and duplicate proof detection. Fraudsters don't stand a chance.",
  },
  {
    icon: TrendingUp,
    title: "Trust Performance Score",
    description:
      "A 0–100 score that tracks your dispute history. Better scores unlock premium features automatically.",
  },
  {
    icon: BarChart3,
    title: "Intelligence Dashboard",
    description:
      "Conversion analytics, Paystack vs manual comparison, and revenue protection metrics in real-time.",
  },
  {
    icon: Zap,
    title: "Instant Paystack Verification",
    description:
      "Webhook-driven payment confirmation. No more waiting for screenshots or manual bank checks.",
  },
  {
    icon: FileText,
    title: "Immutable Audit Trail",
    description:
      "Every scan, lock, payment, and dispute is permanently recorded. Full compliance, zero disputes.",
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
              className="bg-card rounded-3xl p-8 border border-border hover:border-primary/20 hover:shadow-lg transition-all duration-300 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-brand-muted flex items-center justify-center mb-5 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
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
