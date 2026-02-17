"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Zap,
  Lock,
  Receipt,
  Download,
  Loader2,
  ImagePlus,
  Plus,
  Building2,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type PegTagData,
  formatNaira,
  type IntegrityStatus,
} from "@/lib/pegtag";
import { cn } from "@/lib/utils";
import { deletePegTagAction } from "@/app/actions/tags";
import { exportLockEventsAction } from "@/app/actions/audit";
import { toast } from "sonner";
import { SettingsDialog } from "@/components/SettingsDialog";
import { BankDetailsDialog } from "@/components/BankDetailsDialog";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { ConversionAnalyticsCard } from "@/components/dashboard/ConversionAnalyticsCard";
import { TrendCharts } from "@/components/dashboard/TrendCharts";
import { VolatilityReportCard } from "@/components/dashboard/VolatilityReportCard";
import { AlertsIconPopover } from "@/components/dashboard/AlertsIconPopover";
import { TagList } from "@/components/dashboard/TagList";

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
    business_name?: string | null;
    paystack_public_key?: string | null;
    bank_name?: string | null;
    bank_account_number?: string | null;
    bank_account_name?: string | null;
  };
  metrics: {
    manualDisputeRate: number;
    disputesAwayFromRestricted: number;
    estimatedMonthlySavings: number;
    affiliateRevenuePotential: number;
    revenueProtected: number;
    manualPaidCount: number;
    paystackPaidCount: number;
    successRate: number;
    disputeRate: number;
    totalCreated: number;
    convertingCount: number;
    nonConvertingCount: number;
    conversionRate: number;
    totalViews: number;
  };
  trends?: Array<{ date: string; created: number; paid: number }>;
  currentRatesByCurrency?: Record<string, number>;
  staleRateCount?: number;
  userEmail: string;
  notifications?: Array<{
    id: string;
    type: string;
    lock_id: string;
    product_name: string | null;
    final_price: number | null;
    created_at: string;
  }>;
}

export default function DashboardClient({
  tags: initialTags,
  merchantData,
  metrics,
  trends = [],
  currentRatesByCurrency = {},
  staleRateCount = 0,
  userEmail,
  notifications = [],
}: DashboardClientProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags || []);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBankDetails, setShowBankDetails] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const paystackAffiliateLink =
    process.env.NEXT_PUBLIC_PAYSTACK_AFFILIATE_LINK ||
    "https://paystack.com";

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
        toast.error(
          result.success ? "No data" : (result as { message: string }).message,
        );
      }
    } catch {
      toast.error("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const currentTier = PRICING_TIERS[merchantData.subscription_tier || "free"];
  const isFreeTier = merchantData.subscription_tier === "free";
  const usageCount = isFreeTier
    ? 5 - Math.min(5, merchantData.lock_credits ?? 5)
    : merchantData.monthly_locks_used || 0;
  const usageLimit = currentTier.locks;
  const hasOverage = merchantData.overage_bill > 0;
  const isBlocked = isFreeTier && (merchantData.lock_credits ?? 5) <= 0;

  const handleTagSelect = (tagId: string) => {
    router.push(`/verify/${tagId}`);
  };

  const handleTagDelete = async (
    e: React.MouseEvent,
    tagId: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Remove this lock from active ledger?")) return;
    setIsDeleting(tagId);
    try {
      const result = await deletePegTagAction(tagId);
      if (result.success) {
        setTags((prev) => prev.filter((t) => t.id !== tagId));
        toast.success("Liability removed");
      } else {
        if (result.message?.includes("Session expired")) {
          toast.error("Session expired. Please sign in again.");
          router.push("/auth");
        } else {
          toast.error("Couldn't remove. Please try again.");
        }
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsDeleting(null);
    }
  };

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
          business_name: merchantData.business_name ?? null,
          paystack_public_key: merchantData.paystack_public_key ?? null,
        }}
        tier={merchantData.subscription_tier}
        userEmail={userEmail}
      />

      <BankDetailsDialog
        isOpen={showBankDetails}
        onClose={() => setShowBankDetails(false)}
        currentBank={{
          bank_name: merchantData.bank_name ?? null,
          bank_account_number: merchantData.bank_account_number ?? null,
          bank_account_name: merchantData.bank_account_name ?? null,
        }}
      />

      <div className="container mx-auto px-4 md:px-6 py-6 md:py-8 max-w-6xl space-y-6 md:space-y-10 pb-24 animate-in fade-in duration-300">
        {/* Page Header */}
        <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                Merchant Dashboard
              </h1>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider",
                  merchantData.subscription_tier === "free" &&
                    "bg-slate-100 text-slate-600",
                  merchantData.subscription_tier === "starter" &&
                    "bg-orange-100 text-orange-700",
                  merchantData.subscription_tier === "growth" &&
                    "bg-emerald-100 text-emerald-700",
                  merchantData.subscription_tier === "business" &&
                    "bg-indigo-100 text-indigo-700",
                )}
              >
                {currentTier.name}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Manage price integrity and audit trade performance.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {/* Status + Toolbar row */}
            <div className="flex items-center gap-2 flex-wrap">
            {/* Status bar */}
            <div className="flex items-center gap-1.5 sm:gap-2 text-slate-600">
              <div
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
                  usageCount >= usageLimit
                    ? "bg-amber-50 text-amber-700"
                    : "bg-slate-50 text-slate-600",
                )}
              >
                <Lock className="h-3.5 w-3.5" />
                {usageCount} / {currentTier.locks >= 999999 ? "∞" : usageLimit}
              </div>
              {hasOverage && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-600 text-xs font-medium">
                  <Receipt className="h-3.5 w-3.5" />
                  {formatNaira(merchantData.overage_bill)} overage
              </div>
            )}
            </div>

            {/* Toolbar: icon actions */}
            <div className="flex items-center gap-0.5 border border-slate-200 rounded-lg p-1 bg-white hover:border-slate-300 transition-colors shrink-0">
              <AlertsIconPopover
                disputesAway={metrics.disputesAwayFromRestricted}
                manualDisputeRate={metrics.manualDisputeRate}
                estimatedSavings={formatNaira(metrics.estimatedMonthlySavings)}
                onUpgradeClick={() => setShowUpgrade(true)}
                buyerLockedNotifications={notifications.filter((n) => n.type === "BUYER_LOCKED")}
                staleRateCount={isFreeTier ? 0 : staleRateCount}
                hideStaleRatesInPopover={
                  merchantData.subscription_tier === "growth" ||
                  merchantData.subscription_tier === "business"
                }
              />
              {(merchantData.subscription_tier === "growth" ||
                merchantData.subscription_tier === "business") && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleExportAudit}
                  disabled={isExporting}
                  className="h-8 w-8 rounded-md text-slate-500 hover:text-slate-700"
                  title="Export audit log"
                >
                  {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                </Button>
              )}
              {merchantData.subscription_tier !== "free" && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowBankDetails(true)}
                    className="h-8 w-8 rounded-md text-slate-500 hover:text-slate-700"
                    title="Bank details"
                  >
                    <Building2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      window.open(paystackAffiliateLink, "_blank", "noopener,noreferrer")
                    }
                    className="h-8 w-8 rounded-md text-slate-500 hover:text-slate-700"
                    title="Link Paystack"
                  >
                    <CreditCard className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
            </div>

            {/* Action buttons row */}
            <div className="flex items-center gap-2 flex-wrap">
            {/* Free: Add Brand Logo + Add Bank Details (full labels) */}
            {merchantData.subscription_tier === "free" && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setShowSettings(true)}
                  className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg border-slate-200 gap-1.5 sm:gap-2 hover:bg-slate-50 hover:border-slate-300 transition-colors text-xs sm:text-sm"
                >
                  <ImagePlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600 shrink-0" />
                  Add Brand Logo
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowBankDetails(true)}
                  className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg border-slate-200 gap-1.5 sm:gap-2 hover:bg-slate-50 hover:border-slate-300 transition-colors text-xs sm:text-sm"
                >
                  <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600 shrink-0" />
                  Add Bank Details
                </Button>
              </>
            )}

            {/* Starter, Growth, Business: Brand Settings + Bank Details (manual tags need bank info for verify page) */}
            {(merchantData.subscription_tier === "starter" ||
              merchantData.subscription_tier === "growth" ||
              merchantData.subscription_tier === "business") && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setShowSettings(true)}
                  className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg border-slate-200 gap-1.5 sm:gap-2 hover:bg-slate-50 hover:border-slate-300 transition-colors text-xs sm:text-sm"
                >
                  <ImagePlus className="h-4 w-4 text-slate-600 shrink-0" />
                  Brand Settings
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowBankDetails(true)}
                  className="h-9 sm:h-10 px-3 sm:px-4 rounded-lg border-slate-200 gap-1.5 sm:gap-2 hover:bg-slate-50 hover:border-slate-300 transition-colors text-xs sm:text-sm"
                >
                  <Building2 className="h-4 w-4 text-slate-600 shrink-0" />
                  Bank Details
                </Button>
              </>
            )}

            {/* Primary CTA */}
            {isBlocked ? (
              <Button
                onClick={() => setShowUpgrade(true)}
                className="h-9 sm:h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm shrink-0"
              >
                <Zap className="h-4 w-4 mr-2 text-orange-400 shrink-0" /> Upgrade
              </Button>
            ) : (
              <Link href="/create" className="shrink-0">
                <Button className="h-9 sm:h-10 px-4 rounded-lg w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm">
                  <Plus className="h-4 w-4 mr-2 shrink-0" /> New Lock
                </Button>
              </Link>
            )}
            </div>
          </div>
        </header>

        {/* Analytics Section */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Intelligence
          </h2>

          <div
            className={cn(
              "grid gap-5 items-stretch",
              merchantData.subscription_tier === "free"
                ? "grid-cols-1"
                : "grid-cols-1 lg:grid-cols-3",
            )}
          >
            <div
              className={cn(
                "animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex",
                merchantData.subscription_tier !== "free" && "lg:col-span-1",
              )}
              style={{ animationDelay: "0ms", animationFillMode: "both" }}
            >
              <div className="flex-1 min-w-0 h-full">
                <StatsCard
                  trustScore={merchantData.trust_score}
                  integrityStatus={merchantData.integrity_status}
                  successRate={metrics.successRate}
                  disputeRate={metrics.disputeRate}
                />
              </div>
            </div>

            {merchantData.subscription_tier !== "free" && (
              <div
                className="animate-in fade-in slide-in-from-bottom-4 duration-500 lg:col-span-2 h-full flex"
                style={{ animationDelay: "80ms", animationFillMode: "both" }}
              >
                <div className="flex-1 min-w-0 h-full">
                  <ConversionAnalyticsCard
                    manualPaidCount={metrics.manualPaidCount}
                    paystackPaidCount={metrics.paystackPaidCount}
                    revenueProtected={metrics.revenueProtected}
                    formatNaira={formatNaira}
                    tier={merchantData.subscription_tier}
                    onUpgradeClick={() => setShowUpgrade(true)}
                    totalCreated={metrics.totalCreated}
                    convertingCount={metrics.convertingCount}
                    nonConvertingCount={metrics.nonConvertingCount}
                    conversionRate={metrics.conversionRate}
                    totalViews={metrics.totalViews}
                  />
                </div>
              </div>
            )}
          </div>

          {(merchantData.subscription_tier === "growth" ||
            merchantData.subscription_tier === "business") &&
            staleRateCount > 0 && (
            <div
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
              style={{ animationDelay: "100ms", animationFillMode: "both" }}
            >
              <VolatilityReportCard staleRateCount={staleRateCount} />
            </div>
          )}

          {merchantData.subscription_tier !== "free" && (
            <div
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
              style={{ animationDelay: "120ms", animationFillMode: "both" }}
            >
              <TrendCharts
                data={trends}
                tier={merchantData.subscription_tier}
              />
            </div>
          )}

          {merchantData.subscription_tier === "free" && (
            <div
              className="animate-in fade-in slide-in-from-bottom-4 duration-500 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-8 text-center"
              style={{ animationDelay: "80ms", animationFillMode: "both" }}
            >
              <p className="text-sm font-semibold text-slate-600">
                Upgrade to unlock Intelligence: views, conversion analytics, trends, volatility report, and export.
              </p>
              <Button
                variant="outline"
                onClick={() => setShowUpgrade(true)}
                className="mt-4 border-orange-200 text-orange-700 hover:bg-orange-50"
              >
                Upgrade to see analytics →
              </Button>
            </div>
          )}
        </section>

        {/* Tag List */}
        <TagList
          tags={tags}
          onTagSelect={handleTagSelect}
          onTagDelete={handleTagDelete}
          isDeletingId={isDeleting}
          businessName={merchantData.business_name ?? null}
          brandColor={merchantData.brand_color ?? null}
          currentRatesByCurrency={currentRatesByCurrency}
          showPriceChangeNotification={!isFreeTier}
          conversionStats={
            merchantData.subscription_tier !== "free"
              ? {
                  totalCreated: metrics.totalCreated,
                  convertingCount: metrics.convertingCount,
                  nonConvertingCount: metrics.nonConvertingCount,
                  conversionRate: metrics.conversionRate,
                }
              : undefined
          }
        />
      </div>
    </>
  );
}
