// Dev: Phase 1 — Trust policy strip as it will appear in Settings (Brand).
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

const TRUST_POLICY_COPY =
  "If the buyer uploads fake proof or never uploads proof, you are not penalized. Disputes only count when you reject a fair claim.";

export default function DevProPhase1SettingsPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">Phase 1 · Settings trust strip (dev)</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>

        <p className="text-sm text-slate-600">
          This strip will appear in Brand Settings. Below is the exact component.
        </p>

        {/* Mimic Settings dialog context: bordered section */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800 mb-4">Brand Settings</h2>
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden />
              <div>
                <p className="text-xs font-semibold text-emerald-900">Trust & dispute policy</p>
                <p className="text-sm text-emerald-800 mt-0.5 leading-relaxed">
                  {TRUST_POLICY_COPY}
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          After approval, we add this to the real Settings dialog.
        </p>
      </div>
    </div>
  );
}
