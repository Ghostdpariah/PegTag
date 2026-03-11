// Dev: Phase 5 (Instrumentation) — FX-exposed cohort definition and metrics.
import Link from "next/link";
import { getPhase5CohortMetrics } from "@/lib/phase5-cohort";
import { BarChart3, Users, Tag, CreditCard, AlertTriangle, Eye, CheckCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DevProPhase5Page() {
  const metrics = await getPhase5CohortMetrics();

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Phase 5: Instrumentation</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>

        <p className="text-sm text-slate-600">
          FX-exposed serious cohort: merchants who create tags with non-NGN peg currency
          AND (Paystack connected OR store slug set). Use metrics for prioritization.
        </p>

        {/* Cohort definition */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest mb-4 flex items-center gap-2">
            <Users className="w-4 h-4" />
            Cohort definition
          </h2>
          <ul className="text-sm text-slate-700 space-y-2">
            <li>• Has at least one tag with <code className="bg-slate-100 px-1 rounded">peg_currency</code> ≠ NGN</li>
            <li>• AND (Paystack connected OR <code className="bg-slate-100 px-1 rounded">profile_slug</code> set)</li>
          </ul>
          <p className="text-2xl font-black text-slate-900 mt-4 tabular-nums">{metrics.cohortSize}</p>
          <p className="text-xs text-slate-500">merchants in cohort</p>
        </section>

        {/* Metrics */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-6">
          <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Cohort metrics
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <Tag className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Active FX tags</span>
              </div>
              <p className="text-xl font-black text-slate-800 tabular-nums">{metrics.activeFxProtectedTagsCount}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Tags with non-NGN peg from cohort</p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <CreditCard className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Paystack / Manual</span>
              </div>
              <p className="text-lg font-bold text-slate-800">{metrics.paystackVsManualRatio}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {metrics.paystackCount} Paystack, {metrics.manualCount} manual (paid)
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Dispute rate</span>
              </div>
              <p className="text-xl font-black text-slate-800 tabular-nums">{metrics.disputeRate.toFixed(1)}%</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Of resolved (PAID + DISPUTED)</p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <Eye className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Store page views</span>
              </div>
              <p className="text-xl font-black text-slate-800 tabular-nums">{metrics.storePageViews}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">/s/[slug] visits (cohort merchants)</p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 col-span-2">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <CheckCircle className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Verify conversion</span>
              </div>
              <div className="flex items-baseline gap-3 mt-1">
                <p className="text-xl font-black text-slate-800 tabular-nums">{metrics.verifyConversion.toFixed(1)}%</p>
                <span className="text-xs text-slate-500">
                  {metrics.paidCount} paid / {metrics.totalVerifyViews} verify views
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                High store visits + low conversion → improve verify flow
              </p>
            </div>
          </div>
        </section>

        <p className="text-xs text-slate-500">
          Store views tracked via <code className="bg-slate-100 px-1 rounded">StorePageViewTracker</code> on /s/[slug].
          Run migration <code className="bg-slate-100 px-1 rounded">20250230000003_store_page_views.sql</code>.
        </p>
      </div>
    </div>
  );
}
