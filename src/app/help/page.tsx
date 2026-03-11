"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { HelpCircle, Mail, Bug, MessageCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

const SUPPORT_EMAIL = "support@pegtag.io";
const BUG_SUBJECT = "PegTag Bug Report";
const HELP_SUBJECT = "PegTag Help Request";

const faqs = [
  {
    q: "How do I create a price tag?",
    a: "Sign in, go to Create (or Dashboard → New Tag). Enter your product name, cost, profit margin, and choose manual or Paystack. Set whether the price is negotiable, then generate. Share the link or QR with your buyer.",
  },
  {
    q: "What do On cost and On price mean?",
    a: "These are two ways to set your profit margin when creating a tag. On cost: your margin is a percentage added on top of cost. Formula: price = cost × (1 + margin%). Example: cost ₦100, margin 20% → price ₦120. On price: your margin is the percentage of the sale price that is profit. Formula: price = cost ÷ (1 − margin%). Example: cost ₦80, margin 20% → price ₦100 (₦20 profit). Use On cost for a markup on cost; use On price when you want a specific profit margin on the selling price.",
  },
  {
    q: "What does 'Lock price for X min' mean?",
    a: "When a buyer clicks that button, they start a payment window (they 'lock' the price). For that period (e.g. 15 minutes), the price is held for them. They must complete payment (Paystack or bank transfer + receipt upload) before the window expires. As the merchant, you're notified when a buyer locks: we send you an email and show the tag in your Dashboard so you know they're about to pay.",
  },
  {
    q: "How does price negotiation work?",
    a: "If you created a tag as negotiable, the buyer can propose a different price and add an optional note. We send you an email and show the request in your dashboard (Alerts). You can Accept (tag price updates) or Reject. We send the buyer an email when you respond so they know to check the tag again. After that, they can lock and pay at the current price or submit another proposal.",
  },
  {
    q: "How does auto-refresh protect me from exchange rate volatility?",
    a: "When you enable auto-refresh rules, PegTag checks your unlocked FX tags against the current exchange rate on a schedule. If the rate has moved against you beyond your threshold, we automatically update the tag’s price using your existing cost and profit margin. We only ever move the price up (never down when Naira strengthens), so your profit margin and replacement cost stay protected. Once a buyer locks, their price is fixed for their payment window; they also see a clear note on the verify page that the amount may update until they lock.",
  },
  {
    q: "What is my store link and how do buyers see my items?",
    a: "Your store link is a single URL like pegtag.io/s/yourname that you set from Dashboard → Brand Settings (Store link). Buyers who open it see your store name, short description, trust badge, and all active tags that are still valid. You can paste this link in your Instagram bio or share it anywhere you want buyers to see everything you have ready for sale.",
  },
  {
    q: "What B2B features are available (invoices, quantity tiers, VAT)?",
    a: "On the Growth plan you get B2B tools: quantity tiers (set min/max quantity and unit price so buyers see bulk pricing on the verify page), formal invoices for paid orders, and VAT/tax settings (optional VAT number and business address in Brand Settings for FIRS compliance). Invoices are generated for completed payments; quantity tiers are set when you create a tag in the calculator.",
  },
  {
    q: "Manual vs Paystack — what's the difference?",
    a: "Manual: buyer transfers to your bank account and uploads a receipt; you confirm in Dispute Center. Paystack: buyer pays via card/USSD/bank on Paystack; verification is automatic. Paystack is available on Starter and above.",
  },
  {
    q: "What happens if a buyer doesn't pay in time?",
    a: "When the payment window expires, the buyer's lock expires. No money is taken. You can share the same tag link again or create a new tag. The buyer would need to lock again to get a new window.",
  },
  {
    q: "How do I approve or reject a manual payment?",
    a: "Go to Dashboard → Dispute Center. You'll see pending proofs. Confirm payment only after the funds have landed in your account, then click Confirm Payment. To reject, choose the reason (invalid proof vs payment not received).",
  },
  {
    q: "What is Trust Score and RESTRICTED status?",
    a: "Trust Score reflects your manual verification history. If your dispute rate gets too high, you may be moved to RESTRICTED: manual verification is disabled and Paystack is required for new tags. Approving or rejecting proofs fairly keeps your score healthy.",
  },
  {
    q: "I found a bug. How do I report it?",
    a: "Use the \"Report a bug\" link on this page (or email support@pegtag.io with subject \"PegTag Bug Report\"). Include what you did, what you expected, what happened, and your browser/device if possible. Screenshots help.",
  },
];

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-orange-100 text-orange-600">
              <HelpCircle className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase">
                Help & Support
              </h1>
              <p className="text-slate-500 font-medium mt-1">
                FAQs and how to get in touch.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-lg font-bold text-slate-900 mb-4">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="w-full border border-slate-200 rounded-xl bg-white overflow-hidden">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-slate-200 px-4">
                <AccordionTrigger className="text-left font-semibold text-slate-900 hover:text-orange-600 hover:no-underline py-4">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-slate-600 leading-relaxed pb-4">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl border border-slate-200 bg-slate-50/80 p-8"
        >
          <h2 className="text-lg font-bold text-slate-900 mb-2">Still need help?</h2>
          <p className="text-slate-600 text-sm mb-6">
            Email us for support or to report a problem. We usually respond within one business day.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              asChild
              variant="default"
              className="bg-orange-600 hover:bg-orange-700 font-semibold"
            >
              <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(HELP_SUBJECT)}`}>
                <MessageCircle className="w-4 h-4 mr-2" />
                Contact support
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-slate-300 font-semibold"
            >
              <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(BUG_SUBJECT)}`}>
                <Bug className="w-4 h-4 mr-2" />
                Report a bug
              </a>
            </Button>
          </div>
          <p className="text-xs text-slate-500 mt-4">
            <Mail className="w-3.5 h-3.5 inline mr-1" />
            {SUPPORT_EMAIL}
          </p>
        </motion.div>

        <div className="mt-8 text-center">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
