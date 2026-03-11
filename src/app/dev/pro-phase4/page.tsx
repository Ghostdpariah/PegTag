// Dev: Phase 4 (Calculator staging) — index. Review two-layer layout and contextual help.
import Link from "next/link";

export default function DevProPhase4IndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Phase 4: Calculator Staging</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>
        <p className="text-sm text-slate-600">
          Two-layer calculator (core always visible, advanced collapsible) and contextual FX coverage help. When you approve, we refactor the real Calculator.
        </p>
        <ul className="space-y-3">
          <li>
            <Link
              href="/dev/pro-phase4/calculator"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Calculator — two layers + contextual help
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Core: currency, FX mode, cost, margin, final price, validity. Advanced: VAT, branding, negotiable, shipping.
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}
