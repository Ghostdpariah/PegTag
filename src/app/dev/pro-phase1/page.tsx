// Dev: Phase 1 (Pro improvements) — index. Review all, then we promote to codebase.
import Link from "next/link";

export default function DevProPhase1IndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Phase 1: Store + Trust Surface</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>
        <p className="text-sm text-slate-600">
          Review each preview. When you approve, we implement in the real codebase.
        </p>
        <ul className="space-y-3">
          <li>
            <Link
              href="/dev/pro-phase1/store"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Store page
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Blurb, trust badge, FX Protected pill on cards, Protected by PegTag label
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase1/disputes"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Disputes — trust policy strip
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Copy for Dispute Center
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase1/settings"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Settings — trust policy strip
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Copy for Brand Settings
            </p>
          </li>
          <li>
            <Link
              href="/dev/verify/preview"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Verify page — buyer hint
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Subtle line for buyers (above verify content)
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}
