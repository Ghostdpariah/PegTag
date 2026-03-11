// Dev: Phase 3 — Calculator emphasis: Protected + Paystack "Recommended"; manual de-emphasized for high-ticket.
import Link from "next/link";
import { ShieldCheck, SlidersHorizontal, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DevProPhase3CalculatorPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 3 · Calculator emphasis (dev)</span>
        <Link href="/dev/pro-phase3" className="text-xs text-amber-700 hover:underline">← Phase 3</Link>
      </div>

      <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Calculator mode emphasis</h1>
          <p className="text-sm text-slate-500 mt-1">
            FX Protected + Paystack = &quot;Recommended for serious merchants&quot;. Manual-only de-emphasized for high-ticket.
          </p>
        </div>

        {/* Mock mode toggle with Phase 3 emphasis */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Payment mode</p>
          <div className="flex w-full gap-1 rounded-xl bg-slate-100 p-1" role="group">
            <button
              type="button"
              className={cn(
                "flex-1 flex items-center justify-center gap-2 rounded-lg py-3 px-3 text-xs font-bold uppercase tracking-wide",
                "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-200",
              )}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>FX Protected</span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-emerald-700">
                Recommended
              </span>
            </button>
            <button
              type="button"
              className="flex-1 flex items-center justify-center gap-2 rounded-lg py-3 px-3 text-xs font-bold text-slate-500 hover:bg-white/80"
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              <span>Unprotected</span>
            </button>
          </div>
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            <strong>Recommended for serious merchants.</strong> The FX rate is protected for the payment window and you accept card payments. Buyers pay in Naira; you’re protected if the rate moves.
          </p>
        </div>

        {/* High-ticket de-emphasis: show when manual selected and value is high */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 space-y-3">
          <p className="text-[10px] font-bold uppercase text-amber-700 tracking-widest">When manual is selected (high-value)</p>
          <div className="flex gap-2 rounded-lg border border-amber-200 bg-white p-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Manual transfer only</p>
              <p className="text-xs text-amber-800 mt-0.5">
                For high-ticket items, FX Protected is recommended so the rate is protected for the payment window and you can accept Paystack. Manual = buyer transfers; you bear FX risk if the rate moves before they pay.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          In production: ModeToggle gets <code className="bg-slate-100 px-1 rounded">showRecommended</code>; a conditional note (like above) shows when manual is selected and item cost is above a threshold (e.g. ₦500k or peg currency equivalent).
        </p>
      </div>
    </div>
  );
}
