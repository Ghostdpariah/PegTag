// Dev-only: Preview of delivery (affiliate) flow. Not in production codebase.
"use client";

import Link from "next/link";
import { MessageCircle, Package, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const AFFILIATE_LINK_PLACEHOLDER = "https://example.com/delivery-partner?ref=pegtag";
const PARTNER_NAME = "Delivery Partner";

export default function DevDeliveryPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-lg space-y-10">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            🔧 Dev preview — Delivery (affiliate) flow. No real links or API.
          </p>
          <p className="text-xs text-amber-700 mt-1">
            This shows how &quot;Book delivery&quot; would look for buyer and merchant. Actual codebase unchanged.
          </p>
        </div>

        {/* ---------- 1. Buyer view (after payment) ---------- */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">
            1. Buyer view (after payment)
          </h2>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 text-center">
              Payment verified
            </h3>
            <p className="text-sm text-slate-500 text-center mt-1">
              Next: arrange delivery with the merchant. Delivery cost is between you and them.
            </p>
            <div className="mt-5 space-y-3">
              <Button
                onClick={() => window.open("https://wa.me/1234567890?text=Hi%2C%20I%20paid%20for%20...", "_blank")}
                className="w-full h-12 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <MessageCircle className="h-5 w-5" /> Contact merchant on WhatsApp
              </Button>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-2 text-slate-400">or</span>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => window.open(AFFILIATE_LINK_PLACEHOLDER, "_blank")}
                className="w-full h-11 border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl flex items-center justify-center gap-2"
              >
                <Package className="h-4 w-4" /> Book delivery with {PARTNER_NAME}
              </Button>
              <p className="text-[10px] text-slate-400 text-center">
                Optional. Usually the merchant books the courier; use this if you’re arranging pickup/delivery yourself.
              </p>
            </div>
          </div>
        </section>

        {/* ---------- 2. Merchant view (after a sale) ---------- */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">
            2. Merchant view (after a sale)
          </h2>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-700">
              Sale: <strong>iPhone 15 Pro</strong> — ₦ 1,200,000 (Lock #abc123)
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Buyer can contact you on WhatsApp. Need to send the item? Book a courier below.
            </p>
            <div className="mt-4">
              <Button
                onClick={() => window.open(AFFILIATE_LINK_PLACEHOLDER, "_blank")}
                className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <Package className="h-5 w-5" /> Book pickup / delivery
              </Button>
              <p className="text-[10px] text-slate-400 text-center mt-2">
                Opens {PARTNER_NAME}. You pay them; delivery cost is between you and the buyer.
              </p>
            </div>
          </div>
        </section>

        {/* ---------- Where this would live in real app ---------- */}
        <section className="rounded-lg border border-slate-200 bg-slate-100/50 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Where this would go in the real app
          </h3>
          <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
            <li><strong>Buyer:</strong> Verify page, after &quot;Payment verified&quot; or &quot;Proof submitted&quot; — add the &quot;Book delivery with [Partner]&quot; button below Contact merchant.</li>
            <li><strong>Merchant:</strong> Dashboard (e.g. tag detail or after payment notification) — add &quot;Book pickup/delivery&quot; for that lock.</li>
            <li>Replace <code className="bg-slate-200 px-1 rounded text-xs">{AFFILIATE_LINK_PLACEHOLDER}</code> with real affiliate URL.</li>
          </ul>
        </section>

        <Link
          href="/dev"
          className="inline-block text-sm font-medium text-orange-600 hover:underline"
        >
          ← Back to Dev
        </Link>
      </div>
    </div>
  );
}
