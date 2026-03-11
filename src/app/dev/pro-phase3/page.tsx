// Dev: Phase 3 (Opinionated workflow) — index. Review setup box, calculator emphasis, checklist.
import Link from "next/link";

export default function DevProPhase3IndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Phase 3: Opinionated Workflow</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>
        <p className="text-sm text-slate-600">
          Dashboard &quot;Your setup&quot; box, calculator emphasis (Protected recommended), and pro setup checklist. When you approve, we add these to the real dashboard and create flow.
        </p>
        <ul className="space-y-3">
          <li>
            <Link
              href="/dev/pro-phase3/dashboard"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Dashboard — Your setup box
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Paystack connected? Store live? Branding set? Clear CTAs for what’s missing
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase3/calculator"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Calculator — Protected recommended
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Emphasize FX Protected + Paystack; de-emphasize manual for high-ticket
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase3/checklist"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Pro setup checklist
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Connect Paystack → Branding → Store link → Create first tag
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}
