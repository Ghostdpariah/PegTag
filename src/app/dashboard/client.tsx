"use client";

import { useState, useCallback } from "react";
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
  Copy,
  ExternalLink,
  CreditCard,
  Store,
  Palette,
  Tag,
  CheckCircle2,
  Settings,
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
import {
  PRICING_TIERS,
  tierHasPriceChangeNotifications,
  type SubscriptionTier,
} from "@/lib/tiers";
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
    profile_slug?: string | null;
    contact_whatsapp?: string | null;
    bank_name?: string | null;
    bank_account_number?: string | null;
    bank_account_name?: string | null;
    vat_number?: string | null;
    business_address?: string | null;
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
  priceRequests?: Array<{
    id: string;
    lock_id: string;
    proposed_price: number;
    note: string | null;
    product_name: string | null;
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
  priceRequests = [],
}: DashboardClientProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags || []);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBankDetails, setShowBankDetails] = useState(false);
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
  const canShowPriceChangeNotifications = tierHasPriceChangeNotifications(
    merchantData.subscription_tier,
  );
  const usageCount = isFreeTier
    ? 5 - Math.min(5, merchantData.lock_credits ?? 5)
    : merchantData.monthly_locks_used || 0;
  const usageLimit = currentTier.locks;
  const hasOverage = merchantData.overage_bill > 0;
  const isBlocked = isFreeTier && (merchantData.lock_credits ?? 5) <= 0;

  const handleTagSelect = useCallback((tagId: string) => {
    router.push(`/dashboard/tag/${tagId}`);
  }, [router]);

  const handleTagDelete = useCallback(
    async (e: React.MouseEvent, tagId: string) => {
      e.preventDefault();
      e.stopPropagation();
      if (!confirm("Delete this tag?")) return;
      setIsDeleting(tagId);
      try {
        const result = await deletePegTagAction(tagId);
        if (result.success) {
          setTags((prev) => prev.filter((t) => t.id !== tagId));
          router.refresh();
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
    },
    [router],
  );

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
          profile_slug: merchantData.profile_slug ?? null,
          contact_whatsapp: merchantData.contact_whatsapp ?? null,
          store_blurb: (merchantData as { store_blurb?: string | null }).store_blurb ?? null,
          vat_number: (merchantData as { vat_number?: string | null }).vat_number ?? null,
          business_address: (merchantData as { business_address?: string | null }).business_address ?? null,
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

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-nowrap sm:gap-2 md:gap-3">
            {/* Status badge */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <div
                className={cn(
                  "flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap",
                  usageCount >= usageLimit
                    ? "bg-amber-50 text-amber-700"
                    : "bg-slate-50 text-slate-600",
                )}
              >
                <Lock className="h-3.5 w-3.5 shrink-0" />
                {usageCount}/{currentTier.locks >= 999999 ? "∞" : usageLimit}
              </div>
              {hasOverage && (
                <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-slate-50 text-slate-600 text-[11px] sm:text-xs font-medium whitespace-nowrap">
                  <Receipt className="h-3.5 w-3.5 shrink-0" />
                  {formatNaira(merchantData.overage_bill)}
                </div>
              )}
            </div>

            {/* Text buttons: Alerts (popover), Export, Brand, Bank, New Tag */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0 flex-wrap">
              <AlertsIconPopover
                disputesAway={metrics.disputesAwayFromRestricted}
                manualDisputeRate={metrics.manualDisputeRate}
                estimatedSavings={formatNaira(metrics.estimatedMonthlySavings)}
                onUpgradeClick={() => setShowUpgrade(true)}
                buyerLockedNotifications={notifications.filter((n) => n.type === "BUYER_LOCKED")}
                priceRequests={priceRequests}
                staleRateCount={canShowPriceChangeNotifications ? staleRateCount : 0}
                hideStaleRatesInPopover={
                  merchantData.subscription_tier === "growth" ||
                  merchantData.subscription_tier === "business"
                }
              />
              {(merchantData.subscription_tier === "growth" ||
                merchantData.subscription_tier === "business") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportAudit}
                  disabled={isExporting}
                  className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border-slate-200 text-xs font-medium shrink-0"
                >
                  {isExporting ? (
                    <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin shrink-0" />
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 shrink-0" />
                      Export
                    </>
                  )}
                </Button>
              )}
              {(merchantData.subscription_tier === "free" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSettings(true)}
                    className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border-slate-200 text-xs font-medium shrink-0"
                  >
                    <ImagePlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 text-slate-600 shrink-0" />
                    Brand
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowBankDetails(true)}
                    className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border-slate-200 text-xs font-medium shrink-0"
                  >
                    <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 text-slate-600 shrink-0" />
                    Bank
                  </Button>
                </>
              )) ||
                (merchantData.subscription_tier !== "free" && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSettings(true)}
                      className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border-slate-200 text-xs font-medium shrink-0"
                    >
                      <ImagePlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 text-slate-600 shrink-0" />
                      Brand
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowBankDetails(true)}
                      className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border-slate-200 text-xs font-medium shrink-0"
                    >
                      <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 text-slate-600 shrink-0" />
                      Bank
                    </Button>
                  </>
                ))}
              {isBlocked ? (
                <Button
                  size="sm"
                  onClick={() => setShowUpgrade(true)}
                  className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shrink-0"
                >
                  <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 text-orange-400 shrink-0" />
                  Upgrade
                </Button>
              ) : (
                <Link href="/create" className="shrink-0">
                  <Button
                    size="sm"
                    className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs w-full sm:w-auto shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 shrink-0" />
                    New Tag
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Phase 3: Your setup — FX onboarding (Paystack, Store link, Branding, First FX tag) */}
        {(() => {
          const paystackConnected = !!((merchantData.paystack_public_key ?? "") as string).trim();
          const storeSlugSet = !!merchantData.profile_slug?.trim();
          const brandingSet = !!(merchantData.logo_url || (merchantData.business_name ?? "").trim());
          const hasFirstTag = tags.length > 0;
          const slugDisplay = merchantData.profile_slug?.trim().toLowerCase().replace(/[^a-z0-9-]/g, "") || "";
          const stepsComplete = [paystackConnected, storeSlugSet, brandingSet, hasFirstTag].filter(Boolean).length;
          const stepsTotal = 4;
          const allComplete = paystackConnected && storeSlugSet && brandingSet && hasFirstTag;
          return (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
                <Settings className="w-4 h-4 text-slate-500" />
                Your setup
                {allComplete && (
                  <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider ml-1">✓ All set</span>
                )}
              </h2>
              {!allComplete && (
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-orange-500 transition-all duration-300"
                      style={{ width: `${(stepsComplete / stepsTotal) * 100}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 tabular-nums">{stepsComplete}/{stepsTotal}</span>
                </div>
              )}
              <p className="text-xs text-slate-500 mb-4">
                {allComplete
                  ? "You're ready to create tags and share your store link with buyers."
                  : "Get set up for FX: connect Paystack, set your store link, add branding, then create your first tag."}
              </p>
              {!allComplete && (
                <Link
                  href="/onboarding"
                  className="mb-4 inline-flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                >
                  Guided setup →
                </Link>
              )}
              <ul className="space-y-3">
                <li className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-slate-500 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Connect Paystack</p>
                    <p className="text-xs text-slate-500">
                      {paystackConnected ? "Connected — accept card payments with instant verification" : "Accept cards & lock FX rates automatically"}
                    </p>
                    </div>
                  </div>
                  {paystackConnected ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <Button variant="ghost" size="sm" className="text-xs font-semibold text-orange-600 shrink-0" onClick={() => setShowSettings(true)}>
                      Connect →
                    </Button>
                  )}
                </li>
                <li className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Store className="w-5 h-5 text-slate-500 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Store link</p>
                      <p className="text-xs text-slate-500">
                        {storeSlugSet ? `Live at /s/${slugDisplay} — one link for your Instagram bio` : "One link for your bio so buyers see all items"}
                      </p>
                    </div>
                  </div>
                  {storeSlugSet ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <Button variant="ghost" size="sm" className="text-xs font-semibold text-orange-600 shrink-0" onClick={() => setShowSettings(true)}>
                      Set link →
                    </Button>
                  )}
                </li>
                <li className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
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
                    <Button variant="ghost" size="sm" className="text-xs font-semibold text-orange-600 shrink-0" onClick={() => setShowSettings(true)}>
                      Brand settings →
                    </Button>
                  )}
                </li>
                {!hasFirstTag && (
                  <li className="flex items-center justify-between gap-4 rounded-xl border border-amber-100 bg-amber-50/50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Tag className="w-5 h-5 text-slate-500 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">Create first FX tag</p>
                        <p className="text-xs text-slate-500">Add a product in USD, GBP or EUR — we lock the rate so you don&apos;t lose margin</p>
                      </div>
                    </div>
                    <Link href="/create" className="text-xs font-semibold text-orange-600 hover:underline shrink-0">
                      Create tag →
                    </Link>
                  </li>
                )}
              </ul>
            </section>
          );
        })()}

        {/* Store link — copy for Instagram bio (compact when setup box shown) */}
        {merchantData.profile_slug?.trim() && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600">Store link:</span>
            <code className="text-sm font-mono text-slate-800 truncate max-w-[200px] sm:max-w-none">
              {typeof window !== "undefined" ? window.location.origin : ""}/s/{merchantData.profile_slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")}
            </code>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={async () => {
                  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/s/${merchantData.profile_slug!.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")}`;
                  await navigator.clipboard.writeText(url);
                  toast.success("Store link copied — paste in Instagram bio");
                }}
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                Copy
              </Button>
              <a
                href={`/s/${merchantData.profile_slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center h-8 px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="w-3.5 h-3.5 mr-1" />
                Open store
              </a>
            </div>
          </div>
        )}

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
          showPriceChangeNotification={canShowPriceChangeNotifications}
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
