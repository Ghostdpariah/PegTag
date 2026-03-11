"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, CreditCard, Link2, Tag } from "lucide-react";

type Step = {
  id: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  done: boolean;
};

const STEP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  paystack: CreditCard,
  store: Link2,
  branding: Tag,
  tag: Tag,
};

export default function OnboardingClient({
  steps,
  allComplete,
}: {
  steps: Step[];
  allComplete: boolean;
}) {
  return (
    <div className="space-y-4">
      {steps.map((step) => {
        const Icon = STEP_ICONS[step.id] ?? Tag;
        return (
          <div
            key={step.id}
            className={`rounded-2xl border-2 p-5 transition-all ${
              step.done ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  step.done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {step.done ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-slate-900">{step.title}</h2>
                  {step.done && (
                    <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wide">Done</span>
                  )}
                </div>
                <p className="text-sm text-slate-600 mt-1">{step.desc}</p>
                {!step.done && (
                  <Link
                    href={step.href}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2.5 mt-4 text-sm font-semibold text-white hover:bg-orange-700 min-h-[44px]"
                  >
                    {step.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {allComplete && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
          <div>
            <p className="font-semibold text-emerald-900">You&apos;re all set</p>
            <p className="text-sm text-emerald-800">Create more tags and share your store link with buyers.</p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 mt-3 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Go to Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
