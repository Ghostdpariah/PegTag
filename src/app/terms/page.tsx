"use client";

import { motion } from "framer-motion";
import {
  ShieldAlert,
  Gavel,
  Scale,
  Ban,
  FileCheck,
  Mail,
  MapPin,
  Shield,
  AlertCircle,
  FileText,
  MessageSquare,
} from "lucide-react";

export default function TermsPage() {
  const sections = [
    {
      title: "1. Acceptance",
      icon: FileCheck,
      content:
        "By accessing or using PegTag, you agree to be bound by these Terms of Infrastructure. If you do not agree, do not use the service. Your continued use constitutes acceptance of any amendments.",
    },
    {
      title: "2. Nature of Service",
      icon: Gavel,
      content:
        "PegTag is a technology infrastructure provider. We facilitate the creation of time-locked price data ('Locks') based on third-party market indicators. PegTag is NOT a bank, a money transmitter, or a payment processor. We do not hold, manage, or settle merchant funds.",
    },
    {
      title: "3. Oracle & Pricing Accuracy",
      icon: Scale,
      content:
        "Our system utilizes a consensus of multiple independent FX sources to calculate 'True Rates'. While we apply safety buffers for slippage protection, PegTag does not guarantee that the locked price will perfectly match every specific liquidity source at lock expiry or payment.",
    },
    {
      title: "4. Integrity & Anti-Griefing",
      icon: ShieldAlert,
      content:
        "To protect the ecosystem, we employ automated risk scoring and integrity checks. We track the rate of disputed manual payments. Rejections may be classified as invalid/fraudulent proof (no penalty, subject to abuse limits) or other (counts as dispute). A persistently high dispute rate may result in automated warnings or account restriction, including mandatory use of automated payment verification.",
    },
    {
      title: "5. Limitation of Liability",
      icon: Ban,
      content:
        "PegTag shall not be held liable for any business losses, inventory mismanagement, or currency fluctuations occurring outside the specific parameters of a valid, Active Lock. We receive and process payment provider events (e.g., Paystack webhooks) technically but do not verify final bank-to-bank settlement.",
    },
    {
      title: "6. Governing Law & Jurisdiction",
      icon: MapPin,
      content:
        "These Terms are governed by the laws of the Federal Republic of Nigeria. Any dispute arising from or relating to these Terms or the service shall be subject to the exclusive jurisdiction of the courts of Nigeria.",
    },
    {
      title: "7. Amendments",
      icon: Mail,
      content:
        "PegTag may amend these Terms from time to time. We will notify you of material changes by updating the 'Last Updated' date on this page and, where practicable, by email or in-app notice. Your continued use after the effective date constitutes acceptance of the amended Terms.",
    },
    {
      title: "8. Indemnification",
      icon: Shield,
      content:
        "You agree to indemnify, defend, and hold harmless PegTag and its affiliates, officers, and agents from and against any claims, damages, losses, or expenses arising from your use of the service, your breach of these Terms, or any third-party claim related to your use of PegTag.",
    },
    {
      title: "9. Dispute Resolution",
      icon: AlertCircle,
      content:
        "Before initiating formal proceedings, you agree to contact us in good faith to attempt to resolve any dispute. For disputes with merchants or buyers, PegTag provides dispute resolution tools; however, we do not guarantee outcomes. Disputes between users remain the responsibility of the parties involved.",
    },
    {
      title: "10. Severability, Entire Agreement, Force Majeure",
      icon: FileText,
      content:
        "If any provision of these Terms is held invalid or unenforceable, the remaining provisions remain in effect. These Terms constitute the entire agreement between you and PegTag regarding the service. PegTag shall not be liable for failure or delay due to circumstances beyond reasonable control (including but not limited to acts of God, war, pandemics, government actions, or technical failures).",
    },
    {
      title: "11. Contact",
      icon: MessageSquare,
      content:
        "For questions about these Terms or the service, contact us via the contact details provided on our website or in your account dashboard.",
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
