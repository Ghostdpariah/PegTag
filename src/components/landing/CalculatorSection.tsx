"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function CalculatorSection() {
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
            The Calculator
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-foreground mt-3">
            Cost In, Safe Price Out
          </h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto text-base">
            Enter your cost and margin. We apply live FX rates and protect your replacement value.
            One workflow. Sign up to create your first tag.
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
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold h-12 px-8 rounded-xl"
            >
              Sign up to create your first tag
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
