"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Share2,
  ShieldCheck,
  Lock,
  Bell,
  Store,
  FileText,
  HelpCircle,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const sections = [
  {
    id: "who",
    title: "Who this is for",
    icon: HelpCircle,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed">
          PegTag serves merchants who <strong>source abroad and sell in Nigeria</strong>. Exchange-rate moves make pricing difficult and put your profit margin at risk. PegTag gives you one workflow from cost to payment, with your replacement cost and profit margin protected from volatility.
        </p>
      </>
    ),
  },
  {
    id: "concepts",
    title: "Key concepts",
    icon: Lock,
    content: (
      <>
        <ul className="space-y-3 text-slate-600 leading-relaxed list-none">
          <li>
            <strong className="text-slate-900">Lock.</strong> The buyer has committed to pay and started their payment window. It does not mean the exchange rate is fixed indefinitely.
          </li>
          <li>
            <strong className="text-slate-900">We never lower your price.</strong> When we update a tag, we only apply a higher rate. If the Naira appreciates, we do not reduce the tag price.
          </li>
          <li>
            <strong className="text-slate-900">Replacement cost.</strong> The amount required to source the same product again. The calculator is designed so your price covers cost and margin and stays meaningful when the rate moves.
          </li>
          <li>
            <strong className="text-slate-900">Profit margin.</strong> You set your margin at tag creation. FX-protected tags keep that margin protected when the rate moves against you.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "set-price",
    title: "1. Set your price",
    icon: Calculator,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed mb-4">
          In the calculator you enter your cost and margin. We show you the <strong>safe price to charge</strong>—the Naira amount to share with the buyer—and how much it will cost you to <strong>replace that item</strong>. You see what to charge and what you need to restock.
        </p>
        <p className="text-slate-600 leading-relaxed">
          Your cost, profit model, and the live exchange rate feed into that number so the price stays meaningful when the rate moves.
        </p>
      </>
    ),
  },
  {
    id: "share",
    title: "2. Share the tag",
    icon: Share2,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed mb-4">
          Each tag has a <strong>verify link</strong>. Share it via DM, WhatsApp, or social.
        </p>
        <p className="text-slate-600 leading-relaxed mb-4">
          You may use <strong>branded tags</strong> (logo and brand color) or attach the tag to <strong>product images</strong>. You can also list items on your <strong>store page</strong>: one URL where buyers see your name, description, trust badge, and active tags.
        </p>
      </>
    ),
  },
  {
    id: "volatility",
    title: "3. Volatility protection",
    icon: Bell,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed mb-4">
          In <strong>Dashboard → Volatility</strong> you set when unlocked tags are refreshed to the current rate: for example, when the rate has moved up by a given percentage, or at a set time each day (Nigerian time). Only tags no buyer has locked are refreshed; once a buyer locks, their price is fixed.
        </p>
        <p className="text-slate-600 leading-relaxed">
          We send <strong>volatility alerts</strong> when a tag&apos;s rate has moved meaningfully. You may rely on these rules or update tags manually. We only ever apply a higher rate; we never lower your price when the Naira appreciates.
        </p>
      </>
    ),
  },
  {
    id: "buyer-journey",
    title: "4. The buyer journey",
    icon: Lock,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed mb-4">
          The buyer opens your link and sees the <strong>verify page</strong>: product name, Naira amount, and how long they have to lock and pay. The page may state that the amount can change until they lock.
        </p>
        <p className="text-slate-600 leading-relaxed mb-4">
          They <strong>lock the price</strong> to start their payment window, then pay online or by transfer and proof. Once they lock, their price does not change for that window.
        </p>
      </>
    ),
  },
  {
    id: "get-paid",
    title: "5. You get paid",
    icon: ShieldCheck,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed mb-4">
          Payment via our online gateway is confirmed automatically. For bank transfer, you review the proof in the dashboard and confirm or dispute. Our trust layer helps with duplicate proofs and risk.
        </p>
        <p className="text-slate-600 leading-relaxed">
          The price paid is the locked price—the amount on the tag when the buyer locked. Your profit margin and replacement cost stay protected.
        </p>
      </>
    ),
  },
  {
    id: "store",
    title: "Your store",
    icon: Store,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed">
          Set your store slug and an optional short description in settings. Your store has one URL—Instagram users can add it in their bio. Buyers see your store or company name, description, trust badge, and active tags. Each product card shows the Naira price and the product image if you uploaded one, and links to the verify page for that tag.
        </p>
      </>
    ),
  },
  {
    id: "trust",
    title: "Trust and safety",
    icon: ShieldCheck,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed">
          We use risk scoring, challenge steps, and duplicate-proof detection to reduce abuse. Buyers are informed that false or misleading payment claims affect their standing. Disputes are managed from the dashboard. Your Trust Performance Score reflects integrity and buyer protection; a full event trail is available for export and compliance.
        </p>
      </>
    ),
  },
  {
    id: "b2b",
    title: "B2B",
    icon: FileText,
    content: (
      <>
        <p className="text-slate-600 leading-relaxed">
          For B2B and wholesale transactions, you can configure quantity-based pricing (for example, different unit prices by volume band), issue branded invoices for corporate customers, and enable VAT so your quotes and tags satisfy formal financial requirements.
        </p>
      </>
    ),
  },
];

export default function DevHowItWorksPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <Link href="/dev" className="text-sm text-orange-600 hover:underline font-medium">
          ← Dev index
        </Link>
        <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">
          How It Works (dev)
        </span>
      </div>

      <div className="container mx-auto px-4 sm:px-6 py-12 max-w-3xl">
        <header className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter text-slate-900 mb-4">
            How PegTag works
          </h1>
          <p className="text-lg text-slate-600 max-w-xl mx-auto leading-relaxed">
            From cost and margin to a protected Naira price, one link, and payment—with your profit margin and replacement cost protected.
          </p>
        </header>

        <nav className="mb-16 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">
            On this page
          </h2>
          <ul className="space-y-2">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-slate-700 hover:text-orange-600 font-medium flex items-center gap-2 transition-colors"
                >
                  <ChevronDown className="w-4 h-4 rotate-[270deg] text-slate-400" />
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-14">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
                  <section.icon className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  {section.title}
                </h2>
              </div>
              <div className="max-w-none">{section.content}</div>
            </section>
          ))}
        </div>

        <div className="mt-16 text-center space-y-6">
          <p className="text-slate-600 font-medium">
            Ready to create your first tag?
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth">
              <Button
                size="lg"
                className="h-14 px-8 rounded-2xl font-bold bg-orange-600 hover:bg-orange-700 text-white"
              >
                Sign up / Log in <ArrowRight className="ml-2 w-5 h-5 inline" />
              </Button>
            </Link>
            <Link href="/create" className="text-orange-600 font-semibold hover:underline">
              Go to Create Tag →
            </Link>
          </div>
          <p className="text-sm text-slate-500">
            Production: <Link href="/how-it-works" className="text-orange-600 hover:underline">/how-it-works</Link>
          </p>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-200 text-center text-sm text-slate-500">
          Dev-only draft for review before updating the production How it works page.
        </div>
      </div>
    </div>
  );
}
