// src/app/dashboard/client.tsx
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  Zap,
  Search,
  Trash2,
  Loader2,
  Plus,
  Lock,
  Settings,
  Receipt,
  Calculator,
  ArrowRight,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type PegTagData,
  formatNaira,
  getValidityStatus,
  type IntegrityStatus,
} from "@/lib/pegtag";
import { cn } from "@/lib/utils";
import { deletePegTagAction } from "@/app/actions/tags";
import { exportLockEventsAction } from "@/app/actions/audit";
import { toast } from "sonner";
import { SettingsDialog } from "@/components/SettingsDialog";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";

const UpgradeModal = dynamic(
  () => import("@/components/UpgradeModal").then((mod) => mod.UpgradeModal),
  { ssr: false },
);

interface DashboardClientProps {
  tags: PegTagData[];
  merchantData: {
    integrity_status: IntegrityStatus;
    trust_score: number;
    subscription_tier: SubscriptionTier;
    monthly_locks_used: number;
    lock_credits?: number;
    overage_bill: number;
    paystack_success_count: number;
    brand_color?: string;
    logo_url?: string;
  };
  metrics: {
    manualDisputeRate: number;
    disputesAwayFromRestricted: number;
    estimatedMonthlySavings: number;
    affiliateRevenuePotential: number;
    revenueProtected: number;
    conversionPremium: number;
    manualPaidCount: number;
    paystackPaidCount: number;
  };
  userEmail: string;
}

export default function DashboardClient({
  tags: initialTags,
  merchantData,
  metrics,
  userEmail,
}: DashboardClientProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "valid" | "expired">(
    "all",
  );

  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportAudit = async () => {
    setIsExporting(true);
    try {
      const result = await exportLockEventsAction();
      if (result.success && result.csv) {
        const blob = new Blob([result.csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `pegtag-audit-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Audit log exported");
      } else {
        toast.error(result.success ? "No data" : (result as { message: string }).message);
      }
    } catch {
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  // SaaS Limits Logic
  const currentTier = PRICING_TIERS[merchantData.subscription_tier || "free"];
  const isFreeTier = merchantData.subscription_tier === "free";
  const usageCount = isFreeTier
    ? 5 - Math.min(5, merchantData.lock_credits ?? 5) // Free: 5 - lock_credits = locks used
    : (merchantData.monthly_locks_used || 0);
  const usageLimit = currentTier.locks;
  const hasOverage = merchantData.overage_bill > 0;
  const isBlocked = isFreeTier
    ? (merchantData.lock_credits ?? 5) <= 0
    : usageCount >= usageLimit;

  // Filter Logic
  const filteredTags = useMemo(() => {
    return tags.filter((tag) => {
      const matchesSearch =
        tag.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tag.id.toLowerCase().includes(searchQuery.toLowerCase());
      const status = getValidityStatus(tag.validUntil);
      const matchesFilter =
        statusFilter === "all" ||
        (statusFilter === "valid" && status.isValid) ||
        (statusFilter === "expired" && !status.isValid);
      return matchesSearch && matchesFilter;
    });
  }, [tags, searchQuery, statusFilter]);

  // Navigation Handler
  const handleCardClick = (tagId: string) => {
    router.push(`/verify/${tagId}`);
  };

  const promptDelete = async (e: React.MouseEvent, tagId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Remove this lock from active ledger?")) return;
    setIsDeleting(tagId);
    try {
      const result = await deletePegTagAction(tagId);
      if (result.success) {
        setTags((prev) => prev.filter((t) => t.id !== tagId));
        toast.success("Liability removed");
      } else toast.error("Could not modify ledger");
    } catch (err) {
      toast.error("System error");
    } finally {
      setIsDeleting(null);
    }
  };

  const isEmpty = tags.length === 0;

  return (
    <>
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        userEmail={userEmail}
      />

      <SettingsDialog
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        currentSettings={{
          brand_color: merchantData.brand_color || "#ea580c",
          logo_url: merchantData.logo_url || null,
        }}
        tier={merchantData.subscription_tier}
        userEmail={userEmail}
      />

      <div className="container mx-auto px-4 md:px-6 py-8 space-y-8 pb-20 animate-in fade-in duration-300">
        {/* Header Summary */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">
              Intelligence Hub
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              Manage price integrity and audit trade performance.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Overage Warning */}
            {hasOverage && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-100 rounded-lg animate-pulse">
                <Receipt className="h-4 w-4 text-red-600" />
                <span className="text-xs font-bold text-red-700 uppercase tracking-wide">
                  Overage: {formatNaira(merchantData.overage_bill)}
                </span>
              </div>
            )}

            {/* Usage Counter */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm">
              <Lock className="h-4 w-4 text-slate-400" />
              <span
                className={cn(
                  "text-xs font-black uppercase tracking-widest",
                  usageCount >= usageLimit
                    ? "text-orange-600"
                    : "text-slate-600",
                )}
              >
                {usageCount} / {currentTier.locks >= 999999 ? "∞" : usageLimit}{" "}
                {currentTier.lockLabel}
              </span>
            </div>

            {/* Export Audit - Business only (Full Data Export) */}
            {merchantData.subscription_tier === "business" && (
              <Button
                variant="outline"
                onClick={handleExportAudit}
                disabled={isExporting}
                className="h-10 px-3 rounded-lg border-slate-200"
              >
                {isExporting ? (
                  <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
                ) : (
                  <Download className="h-4 w-4 text-slate-600" />
                )}
              </Button>
            )}
            {/* Settings */}
            <Button
              variant="outline"
              onClick={() => setShowSettings(true)}
              className="h-10 w-10 p-0 rounded-lg border-slate-200"
            >
              <Settings className="w-4 h-4 text-slate-600" />
            </Button>

            {/* Upgrade / Create Action */}
            {isBlocked ? (
              <Button
                onClick={() => setShowUpgrade(true)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg shadow-md animate-pulse"
              >
                <Zap className="h-4 w-4 mr-2 text-orange-400" /> Upgrade Plan
              </Button>
            ) : (
              <Link href="/create">
                <Button className="bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg shadow-md">
                  <Plus className="h-4 w-4 mr-2" /> New Lock
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Intelligence Cards - Dynamic by tier (No Analytics for Free) */}
        <div
          className={cn(
            "grid gap-6",
            merchantData.subscription_tier === "free"
              ? "grid-cols-1 md:grid-cols-1"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
          )}
        >
          <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <ShieldCheck className="h-32 w-32" />
            </div>
            <div className="relative z-10 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Trust Score
              </p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-5xl font-black tracking-tight">
                  {merchantData.trust_score}
                </h2>
                <span className="text-sm font-bold text-slate-500">/100</span>
              </div>
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-black uppercase tracking-widest",
                  merchantData.integrity_status === "RESTRICTED"
                    ? "border-red-500/30 bg-red-500/10 text-red-400"
                    : merchantData.integrity_status === "WARNING"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                      : "border-white/10 bg-white/5 text-emerald-400",
                )}
              >
                <ShieldCheck className="w-3 h-3" />
                {merchantData.integrity_status === "RESTRICTED"
                  ? "Restricted"
                  : merchantData.integrity_status === "WARNING"
                    ? "Warning"
                    : "Good Standing"}
              </div>
            </div>
          </div>

          {merchantData.subscription_tier !== "free" && (
            <>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                <div className="space-y-1 relative z-10">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-1.5">
                    <TrendingUp className="w-3 h-3 text-orange-500" /> Automation
                    Impact
                  </p>
                  <p className="text-sm font-medium text-slate-600 mt-2 leading-relaxed">
                    Paystack converting{" "}
                    <strong className="text-slate-900">
                      {metrics.conversionPremium > 0
                        ? `+${Math.round(metrics.conversionPremium)}%`
                        : "0%"}
                    </strong>{" "}
                    vs manual transfers.
                  </p>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between relative z-10">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">
                      Manual / Paystack
                    </p>
                    <p className="text-lg font-black text-emerald-600">
                      {metrics.manualPaidCount} / {metrics.paystackPaidCount}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowUpgrade(true)}
                    className="text-xs font-bold text-orange-600 hover:bg-orange-50"
                  >
                    Increase Limits <ArrowRight className="ml-1 w-3 h-3" />
                  </Button>
                </div>
              </div>

              {(merchantData.subscription_tier === "starter" ||
                merchantData.subscription_tier === "growth" ||
                merchantData.subscription_tier === "business") && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                  <div className="space-y-1 relative z-10">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      Affiliate Revenue Potential
                    </p>
                    <p className="text-2xl font-black text-slate-900 mt-1">
                      {formatNaira(metrics.affiliateRevenuePotential)}
                    </p>
                    <p className="text-xs text-slate-500">
                      From Paystack volume
                    </p>
                  </div>
                </div>
              )}

              {(merchantData.subscription_tier === "growth" ||
                merchantData.subscription_tier === "business") && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                  <div className="space-y-1 relative z-10">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                      Revenue Protected
                    </p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">
                      {formatNaira(metrics.revenueProtected)}
                    </p>
                    <p className="text-xs text-slate-500">
                      High-risk locks verified
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Disputes Nudge - Link to Dispute Center when close to restricted */}
        {metrics.disputesAwayFromRestricted > 0 &&
          metrics.disputesAwayFromRestricted <= 5 && (
            <Link
              href="/dashboard/disputes"
              className="block bg-amber-50 border border-amber-200 rounded-2xl p-4 hover:bg-amber-100/80 transition-colors"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900">
                    {metrics.disputesAwayFromRestricted} dispute
                    {metrics.disputesAwayFromRestricted === 1 ? "" : "s"} away
                    from restricted status
                  </p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Verify pending manual proofs to maintain your Trust Score.
                  </p>
                  <span className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-amber-700">
                    Go to Dispute Center <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </Link>
          )}

        {/* Nudge - Only for Free/Manual users (Starter+ has Paystack) */}
        {merchantData.subscription_tier === "free" &&
          metrics.manualDisputeRate > 0 &&
          metrics.estimatedMonthlySavings > 0 && (
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-900">
                Your manual dispute rate is {Math.round(metrics.manualDisputeRate)}%.
              </p>
              <p className="text-sm text-amber-800 mt-0.5">
                Switching to Paystack could save you {formatNaira(metrics.estimatedMonthlySavings)}/month in lost time.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2 border-amber-300 text-amber-800 hover:bg-amber-100"
                onClick={() => setShowUpgrade(true)}
              >
                Upgrade to Paystack
              </Button>
            </div>
          </div>
        )}

        {/* Ledger Controls */}
        <div
          className={cn(
            "flex flex-col md:flex-row gap-3 transition-opacity",
            isEmpty && "opacity-50 pointer-events-none",
          )}
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search product or lock ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-11 h-12 bg-white rounded-xl border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-300 font-medium"
            />
          </div>
          <div className="flex gap-2">
            {(["all", "valid", "expired"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={cn(
                  "px-5 h-12 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all",
                  statusFilter === f
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-500 border-slate-200 hover:border-slate-300",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Empty State / List */}
        {isEmpty ? (
          <div className="bg-slate-50/80 border-2 border-dashed border-slate-200 rounded-3xl p-16 flex flex-col items-center text-center space-y-6">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <Calculator className="h-10 w-10 text-slate-400" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                Ledger Empty
              </h3>
              <p className="text-sm text-slate-500 font-medium max-w-xs">
                Create your first price lock to start tracking FX-protected prices.
              </p>
            </div>
            <Link href="/create">
              <Button className="bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl h-12 px-6 shadow-md">
                <Plus className="h-4 w-4 mr-2" /> Create Lock
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTags.map((tag) => (
              <div
                key={tag.id}
                onClick={() => handleCardClick(tag.id)}
                className="group cursor-pointer bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-100/30 transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 active:scale-[0.995]"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {tag.protectionMode === "protected" ? (
                      <ShieldCheck className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    )}
                    <h3 className="font-black text-slate-900 uppercase truncate">
                      {tag.productName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-400">
                    <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                      {tag.id.split("-").pop()}
                    </span>
                    <span>•</span>
                    <span>Input: {tag.costInput.toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-right">
                  <div>
                    <p className="text-lg font-black tracking-tight text-slate-900">
                      {formatNaira(tag.finalPrice)}
                    </p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">
                      {getValidityStatus(tag.validUntil).label}
                    </p>
                  </div>
                  <button
                    onClick={(e) => promptDelete(e, tag.id)}
                    disabled={isDeleting === tag.id}
                    className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                  >
                    {isDeleting === tag.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
