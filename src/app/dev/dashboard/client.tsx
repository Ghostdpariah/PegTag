"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import DashboardClient from "@/app/dashboard/client";
import { type PegTagData, type IntegrityStatus } from "@/lib/pegtag";
import { type SubscriptionTier } from "@/lib/tiers";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";

const TIERS: SubscriptionTier[] = ["free", "starter", "growth", "business"];

/** Sentinel: validUntil in 2099 = validity not started (buyer hasn't opened link) — tag is editable */
const VALIDITY_NOT_STARTED = "2099-12-31T23:59:59.000Z";

const MOCK_TAGS: PegTagData[] = [
  {
    id: "LOCK-A1B2C3",
    tagId: "TAG-X9Y8Z7",
    productName: "iPhone 15 Pro Max",
    finalPrice: 2232100,
    costInput: 1199,
    margin: 15,
    pegCurrency: "USD",
    protectionMode: "protected",
    validUntil: VALIDITY_NOT_STARTED,
    createdAt: new Date().toISOString(),
    riskScoreSnapshot: 10,
    fxRateSnapshot: 1620,
    trustScoreSnapshot: 92,
    includesVat: true,
    status: "ACTIVE", // Green accent bar — buyer can pay
    useBrandedTag: true, // Branded — shows merchant color when tier allows
  },
  {
    id: "LOCK-D4E5F6",
    tagId: "TAG-W6V5U4",
    productName: "MacBook Pro 14\"",
    finalPrice: 1850000,
    costInput: 999,
    margin: 20,
    pegCurrency: "USD",
    protectionMode: "manual",
    validUntil: new Date(Date.now() - 5 * 60000).toISOString(),
    createdAt: new Date().toISOString(),
    riskScoreSnapshot: 10,
    fxRateSnapshot: 1540,
    trustScoreSnapshot: 88,
    includesVat: false,
    status: "EXPIRED", // Red accent bar
    useBrandedTag: false, // PegTag — orange card
  },
];

const metrics = {
  manualDisputeRate: 8,
  disputesAwayFromRestricted: 3,
  estimatedMonthlySavings: 2400,
  affiliateRevenuePotential: 12500,
  revenueProtected: 850000,
  conversionPremium: 45,
  manualPaidCount: 4,
  paystackPaidCount: 8,
  successRate: 92,
  disputeRate: 8,
  totalCreated: 25,
  convertingCount: 12,
  nonConvertingCount: 13,
  conversionRate: 48,
  totalViews: 156,
};

// Mock trend data for last 30 days (deterministic for dev preview)
const MOCK_TRENDS = (() => {
  const data: Array<{ date: string; created: number; paid: number }> = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const date = d.toISOString().slice(0, 10);
    const created = 2 + (i % 5) + (i % 7 === 0 ? 3 : 0);
    const paid = Math.min(1 + (i % 4), created);
    data.push({ date, created, paid });
  }
  return data;
})();

export default function DevDashboardClient() {
  const searchParams = useSearchParams();

  const [tier, setTier] = useState<SubscriptionTier>("growth");
  const [trust, setTrust] = useState(100);

  // Initialize from URL on mount (optional, for deep links)
  useEffect(() => {
    const t = searchParams.get("tier");
    if (t && TIERS.includes(t as SubscriptionTier)) {
      setTier(t as SubscriptionTier);
    }
    const tr = searchParams.get("trust");
    if (tr) {
      const n = parseInt(tr, 10);
      if (!isNaN(n)) setTrust(Math.min(100, Math.max(0, n)));
    }
  }, [searchParams]);

  const merchantData = useMemo(() => {
    const trustScore = trust;
    const integrity_status: IntegrityStatus =
      trustScore >= 70 ? "GOOD" : trustScore >= 40 ? "WARNING" : "RESTRICTED";
    const base = {
      integrity_status,
      trust_score: trustScore,
      subscription_tier: tier,
      overage_bill: 0,
      brand_color: "#ea580c",
      logo_url: undefined as string | undefined,
      business_name: tier !== "free" ? "Demo Store" : null,
    };
    if (tier === "free") {
      return { ...base, monthly_locks_used: 0, lock_credits: 3, paystack_success_count: 0 };
    }
    if (tier === "starter") {
      return { ...base, monthly_locks_used: 12, paystack_success_count: 8 };
    }
    if (tier === "growth") {
      return { ...base, monthly_locks_used: 85, paystack_success_count: 72, brand_color: "#0d9488" };
    }
    return { ...base, monthly_locks_used: 450, paystack_success_count: 420, brand_color: "#1e40af" };
  }, [tier, trust]);

  return (
    <div className="relative">
      {/* Dev Tier Selector Banner */}
      <div className="sticky top-16 z-40 bg-amber-500 text-amber-950 px-4 py-2 border-b border-amber-600">
        <div className="container mx-auto flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
            <SlidersHorizontal className="w-4 h-4" /> Dev Preview — Tier:
          </span>
          <div className="flex gap-2">
            {TIERS.map((t) => (
              <Button
                key={t}
                size="sm"
                variant={tier === t ? "default" : "outline"}
                onClick={() => setTier(t)}
                className={
                  tier === t
                    ? "bg-slate-900 hover:bg-slate-800 text-white"
                    : "bg-white/80 hover:bg-white border-amber-700 text-amber-900"
                }
              >
                {t}
              </Button>
            ))}
          </div>
          <span className="text-xs font-bold">Trust:</span>
          <div className="flex gap-1">
            {[100, 75, 50, 25, 0].map((n) => (
              <Button
                key={n}
                size="sm"
                variant="outline"
                onClick={() => setTrust(n)}
                className={`h-7 px-2 text-xs ${
                  trust === n ? "bg-slate-900 text-white border-slate-900" : "bg-white/80 border-amber-700"
                }`}
              >
                {n}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <DashboardClient
        tags={MOCK_TAGS}
        merchantData={merchantData}
        metrics={metrics}
        trends={MOCK_TRENDS}
        currentRatesByCurrency={{
          USD: 1680,
          GBP: 2150,
        }}
        staleRateCount={tier === "free" ? 0 : 1}
        userEmail="dev@pegtag.local"
      />
    </div>
  );
}
