// Dev: Phase 1 — Trust policy strip as it will appear on Disputes page.
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

const TRUST_POLICY_COPY =
  "If the buyer uploads fake proof or never uploads proof, you are not penalized. Disputes only count when you reject a fair claim.";

export default function DevProPhase1DisputesPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">Phase 1 · Disputes trust strip (dev)</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>

        <p className="text-sm text-slate-600">
          This strip will appear at the top of the Dispute Center. Below is the exact component.
        </p>

        {/* Trust policy strip — production-ready styling */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="text-xs font-semibold text-emerald-900">Your protection</p>
            <p className="text-sm text-emerald-800 mt-0.5 leading-relaxed">
              {TRUST_POLICY_COPY}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Same copy will be used in Brand Settings (trust policy section). After approval, we add this to the real Disputes page and Settings.
        </p>
      </div>
    </div>
  );
}
