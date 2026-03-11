// Dev: Phase 3 — Pro setup checklist (post-signup or inline).
import Link from "next/link";
import { CheckCircle2, Circle, CreditCard, Palette, Link2, Tag, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "paystack", label: "Connect Paystack", desc: "Accept card payments; FX rate protected for each lock", icon: CreditCard, done: true },
  { id: "branding", label: "Set business name & logo", desc: "Logo and brand color for your tags", icon: Palette, done: true },
  { id: "store", label: "Set your store link", desc: "One link for Instagram bio — /s/your-slug", icon: Link2, done: false },
  { id: "first-tag", label: "Create your first tag", desc: "Add a product and get a shareable price link", icon: Tag, done: false },
];

export default function DevProPhase3ChecklistPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 3 · Pro setup checklist (dev)</span>
        <Link href="/dev/pro-phase3" className="text-xs text-amber-700 hover:underline">← Phase 3</Link>
      </div>

      <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Pro setup checklist</h1>
          <p className="text-sm text-slate-500 mt-1">
            Post-signup or inline on dashboard. Order: Paystack → Branding → Store link → First tag.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-1">
          <h2 className="text-sm font-bold text-slate-800 mb-4">Get set up</h2>
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-start gap-4 py-3",
                  i < STEPS.length - 1 && "border-b border-slate-100",
                )}
              >
                <div className="shrink-0 mt-0.5">
                  {step.done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                    <p className="text-sm font-semibold text-slate-800">{step.label}</p>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                  {!step.done && (
                    <Link
                      href={step.id === "first-tag" ? "/create" : "/settings"}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline mt-2"
                    >
                      {step.id === "first-tag" ? "Create tag" : "Go to settings"}
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">
          In production: checklist can appear after signup (onboarding) or as a collapsible &quot;Your setup&quot; strip on the dashboard. Steps are driven by real state (paystack, profile_slug, logo/business_name, has any tag).
        </p>
      </div>
    </div>
  );
}
