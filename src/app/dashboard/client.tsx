"use client";

import { useState, useMemo, useEffect } from "react";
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
  Activity,
  OctagonX,
  CheckCircle2,
  Settings,
  Receipt,
  Calculator,
  ArrowRight,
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
    overage_bill: number;
    lock_credits: number;
    manual_proofs_count: number;
    manual_disputes_count: number;
    paystack_success_count: number;
    brand_color?: string;
    logo_url?: string;
  };
  userEmail: string;
}

export default function DashboardClient({
  tags: initialTags,
  merchantData,
  userEmail,
}: DashboardClientProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "valid" | "expired">(
    "all",
  );

  const [liveRate, setLiveRate] = useState<number>(0);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Resolve SaaS Limits
  const currentTier = PRICING_TIERS[merchantData.subscription_tier || "free"];
  const usageCount = merchantData.monthly_locks_used || 0;
  const usageLimit = currentTier.locks;
  const hasOverage = merchantData.overage_bill > 0;

  const isBlocked =
    merchantData.subscription_tier === "free" && usageCount >= usageLimit;

  useEffect(() => {
    const fetchLiveRate = async () => {
      try {
        const res = await fetch("/api/oracle?currency=USD");
        if (res.ok) {
          const data = await res.json();
          setLiveRate(data.rate);
        }
      } catch (e) {
        console.error("Oracle failed", e);
      }
    };
    fetchLiveRate();
  }, []);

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

  const promptDelete = async (e: React.MouseEvent, tagId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Remove this lock from active ledger?")) return;
    setIsDeleting(tagId);
    try {
      const result = await deletePegTagAction(tagId);
      if (result.success) {
        setTags((prev) => prev.filter((t) => t.id !== tagId));
        toast.success("Liability removed from ledger");
      } else toast.error("Could not modify ledger");
    } catch (err) {
      toast.error("System error");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleCardClick = (tagId: string) => router.push(`/verify/${tagId}`);
  const isEmpty = tags.length === 0;

  const getIntegrityUI = () => {
    if (merchantData.integrity_status === "GOOD")
      return {
        color: "text-emerald-700 bg-emerald-50 border-emerald-200",
        icon: ShieldCheck,
        text: "Good Standing",
      };
    if (merchantData.integrity_status === "WARNING")
      return {
        color: "text-amber-700 bg-amber-50 border-amber-200",
        icon: AlertTriangle,
        text: "Warning: High Disputes",
      };
    return {
      color: "text-red-700 bg-red-50 border-red-200",
      icon: OctagonX,
      text: "RESTRICTED (Forced Paystack)",
    };
  };
  const integrityUI = getIntegrityUI();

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
      />

      <div className="container mx-auto px-4 md:px-6 py-8 space-y-8 pb-20 animate-in fade-in duration-500">
        {/* Header & Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                Intelligence Hub
              </h1>
              <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-slate-200">
                {currentTier.name} Plan
              </span>
            </div>
            <p className="text-xs text-slate-400 font-bold mt-1 flex items-center gap-1">
              <Activity className="w-3 h-3 text-orange-500" /> Infrastructure
              Live
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasOverage && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-red-50 border border-red-100 rounded-full animate-pulse">
                <Receipt className="h-3 w-3 text-red-600" />
                <span className="text-[10px] font-bold text-red-700 uppercase tracking-wide">
                  Overage Bill: {formatNaira(merchantData.overage_bill)}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 px-4 py-2 rounded-full">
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

            <Button
              variant="ghost"
              onClick={() => setShowSettings(true)}
              className="rounded-full w-10 h-10 p-0 border border-slate-200 hover:bg-slate-100"
              title="Settings"
            >
              <Settings className="w-5 h-5 text-slate-600" />
            </Button>

            {isBlocked ? (
              <Button
                size="sm"
                onClick={() => setShowUpgrade(true)}
                className="bg-slate-900 text-white hover:bg-slate-800 rounded-full text-xs font-bold uppercase tracking-widest shadow-md animate-pulse"
              >
                <Zap className="h-3 w-3 mr-1 text-orange-400" /> Upgrade Now
              </Button>
            ) : (
              <Link href="/create">
                <Button
                  size="sm"
                  className="bg-orange-600 text-white hover:bg-orange-700 rounded-full text-xs font-bold uppercase tracking-widest shadow-md"
                >
                  <Plus className="h-3 w-3 mr-1" /> Create Lock
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Intelligence Engines */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <ShieldCheck className="h-32 w-32" />
            </div>
            <div className="relative z-10 space-y-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Trust Performance Score
              </p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-5xl font-black tracking-tight">
                  {merchantData.trust_score}
                </h2>
                <span className="text-sm font-bold text-slate-500">/100</span>
              </div>
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest",
                  integrityUI.color,
                )}
              >
                <integrityUI.icon className="w-3 h-3" /> {integrityUI.text}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-1.5">
                <TrendingUp className="w-3 h-3 text-orange-500" /> Conversion
                Intelligence
              </p>
              <p className="text-sm font-medium text-slate-600 mt-2 leading-relaxed">
                Data shows automated Paystack payments convert{" "}
                <strong className="font-black text-slate-900">
                  22% higher
                </strong>{" "}
                than manual transfers.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between relative z-10">
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">
                  Paystack Sales
                </p>
                <p className="text-lg font-black text-emerald-600">
                  {merchantData.paystack_success_count}
                </p>
              </div>

              {/* ✅ FIX: Button now triggers Settings or Upgrade */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (currentTier.paymentMethod === "manual") {
                    setShowUpgrade(true);
                  } else {
                    setShowSettings(true);
                  }
                }}
                className="text-xs font-bold rounded-lg border-slate-200 hover:border-orange-200 hover:text-orange-600 transition-colors"
              >
                Setup Gateway
              </Button>
            </div>
          </div>
        </div>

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
              placeholder="Search immutable ledger..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-11 h-12 bg-white rounded-xl border-slate-200 focus:ring-orange-500 font-medium"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            {(["all", "valid", "expired"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={cn(
                  "px-5 h-12 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all whitespace-nowrap",
                  statusFilter === f
                    ? "bg-orange-600 text-white border-orange-600 shadow-md"
                    : "bg-white text-slate-500 border-slate-200",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Liabilities List */}
        {isEmpty ? (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-8 sm:p-12 flex flex-col items-center text-center space-y-6">
            <div className="bg-white p-4 rounded-full shadow-sm">
              <Calculator className="h-8 w-8 text-slate-400" />
            </div>
            <div className="max-w-xs space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Ledger Empty</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Secure your first transaction to initiate intelligence tracking.
              </p>
            </div>
            <Link href="/create">
              <Button className="h-12 px-8 bg-slate-900 text-white hover:bg-black rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg">
                Create First Lock <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTags.map((tag) => {
              const statusObj = getValidityStatus(tag.validUntil);
              const isProtected = tag.protectionMode === "protected";
              const isExpired = !statusObj.isValid;

              return (
                <div
                  key={tag.id}
                  onClick={() => handleCardClick(tag.id)}
                  className="group cursor-pointer block bg-white border border-slate-200 rounded-3xl p-5 hover:border-orange-300 hover:shadow-lg transition-all relative overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {isProtected ? (
                          <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                        )}
                        <h3
                          className={cn(
                            "font-black text-slate-900 uppercase truncate",
                            !isExpired && "group-hover:text-orange-600",
                          )}
                        >
                          {tag.productName}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-400">
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                          {tag.id.split("-").pop()}
                        </span>
                        <span>•</span>
                        <span>
                          Input: {tag.pegCurrency === "USD" ? "$" : ""}
                          {tag.costInput.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="hidden md:block text-right border-r border-slate-100 pr-6 mr-2">
                      <p className="text-[9px] uppercase font-black text-slate-400 tracking-widest">
                        Locked Rate
                      </p>
                      <p className="text-xs font-bold text-slate-600 tabular-nums">
                        ₦{tag.fxRateSnapshot.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-right shrink-0">
                      <div>
                        <p
                          className={cn(
                            "text-lg font-black tabular-nums tracking-tight",
                            isExpired
                              ? "text-slate-300 line-through"
                              : "text-slate-900",
                          )}
                        >
                          {formatNaira(tag.finalPrice)}
                        </p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase flex items-center justify-end gap-1">
                          {isExpired ? "Expired" : "Active Lock"}
                          {!isExpired && (
                            <CheckCircle2 className="h-3 w-3 text-green-500" />
                          )}
                        </p>
                      </div>
                      <button
                        onClick={(e) => promptDelete(e, tag.id)}
                        disabled={isDeleting === tag.id}
                        className="p-3 -mr-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      >
                        {isDeleting === tag.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
