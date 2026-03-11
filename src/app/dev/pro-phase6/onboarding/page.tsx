"use client";
// Dev: FX importer onboarding — guided flow (Paystack → Store → First tag).
import Link from "next/link";
import { useState } from "react";
import { CreditCard, Link2, Tag, ArrowRight, CheckCircle2 } from "lucide-react";

const STEPS = [
  {
    id: "paystack",
    title: "Connect Paystack",
    desc: "Accept card payments and get instant verification. No manual proof checks.",
    cta: "Connect in Brand Settings",
    href: "/dashboard",
    icon: CreditCard,
  },
  {
    id: "store",
    title: "Set your store link",
    desc: "One link for your Instagram bio so buyers can see all your items.",
    cta: "Set store link",
    href: "/dashboard",
    icon: Link2,
  },
  {
    id: "tag",
    title: "Create your first FX tag",
    desc: "Add a product in USD, GBP or EUR. We lock the rate so you don't lose margin.",
    cta: "Create tag",
    href: "/create",
    icon: Tag,
  },
];

export default function DevFxOnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<Set<number>>(new Set());

  const handleMarkDone = (i: number) => {
    setCompleted((prev) => new Set(prev).add(i));
    if (i < STEPS.length - 1) setCurrentStep(i + 1);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 6 · FX onboarding (dev)</span>
        <Link href="/dev/pro-phase6" className="text-xs text-amber-700 hover:underline">← Phase 6</Link>
      </div>

      <div className="max-w-lg mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-lg font-bold text-slate-900">FX importer onboarding</h1>
          <p className="text-sm text-slate-500 mt-1">
            Guided flow for merchants who sell in USD/GBP/EUR and settle in NGN.
          </p>
        </div>

        <div className="flex items-center gap-2 mb-6">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= currentStep ? "bg-orange-500" : "bg-slate-200"
              }`}
              title={`Step ${i + 1}`}
            />
          ))}
        </div>

        <div className="space-y-4">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            const isActive = i === currentStep;
            const isDone = completed.has(i);
            return (
              <div
                key={step.id}
                className={`rounded-2xl border-2 p-5 transition-all ${
                  isActive ? "border-orange-300 bg-orange-50/50" : "border-slate-200 bg-white"
                } ${isDone ? "opacity-90" : ""}`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isDone ? "bg-emerald-100 text-emerald-700" : isActive ? "bg-orange-100 text-orange-700" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-slate-900">{step.title}</h2>
                      {isDone && (
                        <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wide">Done</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{step.desc}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <a
                        href={step.href}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                      >
                        {step.cta} <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => handleMarkDone(i)}
                          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Mark done
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {completed.size === STEPS.length && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-900">You're all set</p>
              <p className="text-sm text-emerald-800">Create more tags and share your store link with buyers.</p>
            </div>
          </div>
        )}

        <p className="text-xs text-slate-500">
          Production: show this flow after signup for new merchants, or from Dashboard “Your setup” when steps are incomplete.
        </p>
      </div>
    </div>
  );
}
