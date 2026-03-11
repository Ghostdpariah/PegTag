"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";

// Verify client uses react-paystack, which references window at module load — load only on client to avoid prerender errors.
const VerifyClient = dynamic(
  () => import("@/app/verify/[id]/client"),
  { ssr: false, loading: () => <div className="min-h-[400px] flex items-center justify-center text-slate-500">Loading verify preview…</div> }
);

const BASE_MOCK = {
  id: "LOCK-DEMO12345",
  status: "ACTIVE",
  validity_minutes: 15,
  final_price: 45000,
  includes_vat: false,
  trust_score_snapshot: 92,
  fx_rate_snapshot: 1650,
  use_branded_tag: true,
  merchants: {
    business_name: "Demo Store",
    logo_url: null,
    brand_color: "#ea580c",
    integrity_status: "GOOD",
    bank_name: "GTBank",
    bank_account_number: "0123456789",
    bank_account_name: "Demo Store Ltd",
  },
  tags: {
    product_name: "Wireless Earbuds",
    peg_currency: "USD",
  },
};

export function DevVerifyPreviewClient() {
  const [mode, setMode] = useState<"MANUAL" | "PAYSTACK">("MANUAL");
  const [lockState, setLockState] = useState<"before" | "after">("before");
  const [isClaimer, setIsClaimer] = useState(true); // false = simulate "Locked by another customer"

  const lockData = useMemo(() => {
    const validUntil =
      lockState === "before"
        ? "2099-12-31T23:59:59.000Z"
        : new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const base = {
      ...BASE_MOCK,
      valid_until: validUntil,
      payment_method: mode,
      merchants: {
        ...BASE_MOCK.merchants,
        paystack_public_key:
          mode === "PAYSTACK" ? "pk_test_dev_preview" : null,
      },
    };
    return base;
  }, [mode, lockState]);

  return (
    <div className="relative">
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-lg">
            🔧 Dev Preview — Mock data. Payment actions will fail.
          </div>
          <div className="flex rounded-lg overflow-hidden border border-slate-200 bg-white shadow">
            <Button
              variant={mode === "MANUAL" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs font-semibold"
              onClick={() => setMode("MANUAL")}
            >
              Manual
            </Button>
            <Button
              variant={mode === "PAYSTACK" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs font-semibold"
              onClick={() => setMode("PAYSTACK")}
            >
              Paystack
            </Button>
          </div>
          <div className="flex rounded-lg overflow-hidden border border-slate-200 bg-white shadow">
            <Button
              variant={lockState === "before" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs font-semibold"
              onClick={() => setLockState("before")}
            >
              Before lock
            </Button>
            <Button
              variant={lockState === "after" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs font-semibold"
              onClick={() => setLockState("after")}
            >
              After lock
            </Button>
          </div>
          <div className="flex rounded-lg overflow-hidden border border-slate-200 bg-white shadow">
            <Button
              variant={isClaimer ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs font-semibold"
              onClick={() => setIsClaimer(true)}
            >
              Claimer
            </Button>
            <Button
              variant={!isClaimer ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs font-semibold"
              onClick={() => setIsClaimer(false)}
            >
              Locked view
            </Button>
          </div>
        </div>
      </div>
      <div className="pt-24">
        {/* Phase 1: Buyer hint — will move into verify page on promote */}
        <div className="mx-4 mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center">
          <p className="text-[11px] text-slate-600">
            <strong className="text-slate-700">Phase 1 buyer hint:</strong> Uploading fake receipts or claiming you paid when you haven&apos;t will hurt your standing; merchants are protected.
          </p>
        </div>
        <VerifyClient key={`${mode}-${lockState}-${isClaimer}`} lockData={lockData} isClaimer={isClaimer} />
      </div>
    </div>
  );
}
