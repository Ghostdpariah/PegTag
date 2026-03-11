"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield } from "lucide-react";
import Link from "next/link"; // ✅ Imported Link

export function CTASection() {
  return (
    <section className="py-24 md:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-dot-pattern opacity-40" />
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-foreground rounded-[2rem] p-12 md:p-20 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] rounded-full bg-primary/5 blur-3xl" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-background/10 bg-background/5">
              <Shield className="w-3 h-3 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-widest text-background/60">
                Trusted Infrastructure
              </span>
            </div>
            <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-background">
              Price for Replacement,
              <br />
              <span className="text-primary">Not Yesterday</span>
            </h2>
            <p className="text-background/50 max-w-lg mx-auto">
              Join merchants who protect their profit margins with real-time FX-protected
              pricing. Start with 5 free locks today.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              {/* ✅ FIX: Button is now clickable */}
              <Link href="/auth">
                <Button
                  size="lg"
                  className="h-14 px-8 rounded-xl font-bold bg-orange-600 hover:bg-orange-700 text-white border-0 shadow-lg shadow-orange-500/20"
                >
                  Create Your First Tag <ArrowRight className="ml-2 !size-5" />
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
