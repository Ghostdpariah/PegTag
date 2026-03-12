"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

const CALC_COPY = {
  default: {
    label: "The Calculator",
    title: "Cost In, Safe Price Out",
    description: "Enter your cost and profit margin. We apply live FX rates and protect your replacement value. One workflow. Sign up to create your first tag.",
    cta: "Sign up to create your first tag",
  },
  fx: {
    label: "The Moment It Clicks",
    title: "Set Your Price. Margin Protected.",
    description: "Enter your cost and profit margin. Our calculator reads the live exchange rate and sets a price that’s protected from exchange rate volatility, so what buyers see on the tag matches what you expect to receive. This is where pricing finally clicks.",
    cta: "Create your first tag",
  },
} as const;

export function CalculatorSection({ variant = "default" }: { variant?: "default" | "fx" }) {
  if (variant === "fx") {
    // FX-focused landing: temporarily hide calculator image + CTA section while copy is under review.
    return null;
  }

  const copy = CALC_COPY[variant];
  return (
    <section id="the-calculator" className="py-24 md:py-32 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="text-xs font-black uppercase tracking-widest text-primary">
            {copy.label}
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            {copy.title}
          </h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto text-base">
            {copy.description}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative w-full max-w-xl mx-auto rounded-2xl overflow-hidden border border-border shadow-xl bg-white flex justify-center mb-10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/calculator-preview.jpg"
            alt="PegTag calculator — cost, margin, FX rate, and final price. Create verified price tags."
            className="max-w-full h-auto object-contain block"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex justify-center"
        >
          <Link href="/auth">
            <Button
              variant="default"
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold min-h-[44px] h-12 px-8 rounded-xl"
            >
              {copy.cta}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
