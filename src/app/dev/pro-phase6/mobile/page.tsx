// Dev: Mobile polish — Store & verify flows (checklist + test links).
import Link from "next/link";
import { Smartphone, Check, Circle, ExternalLink } from "lucide-react";

const STORE_CHECKLIST = [
  { id: "touch", label: "Touch targets ≥44px", done: true },
  { id: "sticky", label: "Sticky CTA or clear primary action", done: true },
  { id: "viewport", label: "Readable without zoom (font size, spacing)", done: true },
  { id: "images", label: "Product images responsive (aspect ratio, loading)", done: true },
  { id: "safe", label: "Safe area / notch padding", done: false },
];

const VERIFY_CHECKLIST = [
  { id: "v-touch", label: "Pay / Lock CTA thumb-reachable", done: true },
  { id: "v-form", label: "Inputs large enough, no overflow", done: true },
  { id: "v-summary", label: "Price summary visible above fold", done: true },
  { id: "v-proof", label: "Proof upload works on mobile", done: true },
];

export default function DevMobilePolishPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 6 · Mobile polish (dev)</span>
        <Link href="/dev/pro-phase6" className="text-xs text-amber-700 hover:underline">← Phase 6</Link>
      </div>

      <div className="max-w-xl mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-slate-600" />
            Mobile polish
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Store and verify flows: checklist and how to test in mobile viewport.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest">Store page (/s/[slug])</h2>
          <ul className="space-y-2">
            {STORE_CHECKLIST.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                {item.done ? (
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span className={item.done ? "text-slate-700" : "text-slate-500"}>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 pt-2">
            Test: Chrome DevTools → Toggle device toolbar (Ctrl+Shift+M) → pick iPhone/Android → open a store URL.
          </p>
          <a
            href="/dev/link-in-bio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-orange-600 hover:underline"
          >
            Open store preview in new tab <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest">Verify page (/verify/[id])</h2>
          <ul className="space-y-2">
            {VERIFY_CHECKLIST.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                {item.done ? (
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span className={item.done ? "text-slate-700" : "text-slate-500"}>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 pt-2">
            Test: Same device toolbar; use <strong>/dev/verify/preview</strong> for mock verify page.
          </p>
          <a
            href="/dev/verify/preview"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-orange-600 hover:underline"
          >
            Open verify preview in new tab <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <p className="text-xs font-semibold text-slate-700 mb-1">Production polish ideas</p>
          <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
            <li>Add <code className="bg-slate-200 px-1 rounded">viewport-fit=cover</code> and safe-area insets for notched devices</li>
            <li>Sticky “Lock & pay” bar on verify on scroll</li>
            <li>Larger tap targets for secondary actions (e.g. “Contact merchant”)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
