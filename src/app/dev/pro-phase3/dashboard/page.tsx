// Dev: Phase 3 — "Your setup" box as it will appear on the dashboard.
import Link from "next/link";
import { CheckCircle2, CreditCard, Store, Palette, Settings } from "lucide-react";

// Mock: partial setup (Paystack ✓, Store ✓, Branding missing) so we show one CTA
const MOCK_SETUP = {
  paystackConnected: true,
  storeSlugSet: true,
  brandingSet: false, // logo or business name
};

export default function DevProPhase3DashboardPage() {
  const { paystackConnected, storeSlugSet, brandingSet } = MOCK_SETUP;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 3 · Your setup box (dev)</span>
        <Link href="/dev/pro-phase3" className="text-xs text-amber-700 hover:underline">← Phase 3</Link>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Dashboard preview</h1>
          <p className="text-sm text-slate-500 mt-1">
            This &quot;Your setup&quot; box would sit below the header. Mock: Paystack ✓, Store ✓, Branding missing.
          </p>
        </div>

        {/* Mock dashboard header */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-base font-bold text-slate-800">Merchant Dashboard</h2>
          <p className="text-xs text-slate-500 mt-0.5">starter Plan</p>
        </div>

        {/* Phase 3: Your setup box */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Settings className="w-4 h-4 text-slate-500" />
            Your setup
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Get the most from PegTag: connect payments, set your store link, and add branding.
          </p>
          <ul className="space-y-3">
            <li className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-slate-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">Paystack</p>
                  <p className="text-xs text-slate-500">
                    {paystackConnected ? "Connected — you can accept card payments" : "Not connected"}
                  </p>
                </div>
              </div>
              {paystackConnected ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              ) : (
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-orange-600 hover:underline shrink-0"
                >
                  Connect →
                </Link>
              )}
            </li>
            <li className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
              <div className="flex items-center gap-3">
                <Store className="w-5 h-5 text-slate-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">Store link</p>
                  <p className="text-xs text-slate-500">
                    {storeSlugSet ? "Live at /s/your-slug — share in Instagram bio" : "Not set"}
                  </p>
                </div>
              </div>
              {storeSlugSet ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              ) : (
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-orange-600 hover:underline shrink-0"
                >
                  Set link →
                </Link>
              )}
            </li>
            <li className="flex items-center justify-between gap-4 rounded-xl border border-amber-100 bg-amber-50/50 px-4 py-3">
              <div className="flex items-center gap-3">
                <Palette className="w-5 h-5 text-slate-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">Branding</p>
                  <p className="text-xs text-slate-500">
                    {brandingSet ? "Logo & business name set" : "Default — add logo and business name"}
                  </p>
                </div>
              </div>
              {brandingSet ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              ) : (
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-orange-600 hover:underline shrink-0"
                >
                  Brand settings →
                </Link>
              )}
            </li>
          </ul>
        </section>

        <p className="text-xs text-slate-500">
          In production, each row reflects real merchant data (paystack_public_key, profile_slug, logo_url/business_name). CTAs go to Settings or Create as needed.
        </p>
      </div>
    </div>
  );
}
