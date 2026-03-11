// Dev: Pro Phase 6 — B2B, mobile polish, FX onboarding (staging).
import Link from "next/link";

export default function DevProPhase6IndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Phase 6: B2B, Mobile, Onboarding</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>
        <p className="text-sm text-slate-600">
          Staging for serious FX merchants: B2B (invoices, wholesale), mobile polish, and FX importer onboarding.
        </p>
        <ul className="space-y-3">
          <li>
            <Link
              href="/dev/pro-phase6/b2b"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              B2B — Invoices & bulk/wholesale pricing
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Invoice template, quantity tiers, wholesale vs retail.
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase6/mobile"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Mobile polish — Store & verify flows
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Touch targets, viewport testing, sticky CTAs.
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase6/onboarding"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              FX importer onboarding
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Guided flow: Paystack → Store link → First FX tag.
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}
