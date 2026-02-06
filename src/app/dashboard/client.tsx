"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ShieldCheck,
  Calculator,
  ArrowRight,
  TrendingUp,
  Zap,
  Search,
  Trash2,
  Loader2,
  AlertTriangle,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  XCircle,
  Crown,
  Star,
  Lock,
  Gem, // ✅ Diamond icon for VIPs
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type PegTagData,
  formatNaira,
  getValidityStatus,
  formatTagDate,
} from "@/lib/pegtag";
import { cn } from "@/lib/utils";
import { deletePegTagAction, createPegTagAction } from "@/app/actions";
import { toast } from "sonner";

const UpgradeModal = dynamic(
  () => import("@/components/UpgradeModal").then((mod) => mod.UpgradeModal),
  { ssr: false },
);

// ✅ ADDED 'tier' TO PROPS
interface DashboardClientProps {
  tags: PegTagData[];
  userEmail: string;
  isPro: boolean;
  tier: string;
}

const SAFETY_BUFFER = 1.015;

export default function DashboardClient({
  tags: initialTags,
  userEmail,
  isPro,
  tier, // ✅ Destructure Tier
}: DashboardClientProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "valid" | "expired">(
    "all",
  );

  const [liveRate, setLiveRate] = useState<number>(0);
  const [isLoadingRate, setIsLoadingRate] = useState(true);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [tagToDelete, setTagToDelete] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState<string | null>(null);
  const [selectingDurationId, setSelectingDurationId] = useState<string | null>(
    null,
  );

  const [showUpgrade, setShowUpgrade] = useState(false);

  useEffect(() => {
    const fetchLiveRate = async () => {
      try {
        const res = await fetch("/api/oracle?currency=USD");
        if (res.ok) {
          const data = await res.json();
          setLiveRate(data.rate);
        }
      } catch (e) {
        console.error("Ticker failed", e);
      } finally {
        setIsLoadingRate(false);
      }
    };
    fetchLiveRate();
  }, []);

  const filteredTags = useMemo(() => {
    if (!tags) return [];
    return tags.filter((tag) => {
      const matchesSearch =
        tag.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tag.id.toLowerCase().includes(searchQuery.toLowerCase());

      const status = getValidityStatus(tag.validUntil);

      const matchesFilter =
        statusFilter === "all" ||
        (statusFilter === "valid" &&
          (status.label === "Active" || status.label === "Expiring")) ||
        (statusFilter === "expired" && !status.isValid);

      return matchesSearch && matchesFilter;
    });
  }, [tags, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    if (!tags || tags.length === 0)
      return { activeCount: 0, replacementValue: 0 };

    const activeTags = tags.filter(
      (t) => getValidityStatus(t.validUntil).isValid,
    );

    const rateToUse = liveRate > 0 ? liveRate : 0;

    const totalReplacementValue = activeTags.reduce((sum, t) => {
      if (rateToUse > 0 && t.pegCurrency === "USD") {
        return sum + t.costInput * rateToUse;
      }
      return sum + t.finalPrice;
    }, 0);

    return {
      activeCount: activeTags.length,
      replacementValue: totalReplacementValue,
    };
  }, [tags, liveRate]);

  const promptDelete = (e: React.MouseEvent, tagId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setTagToDelete(tagId);
  };

  const confirmDelete = async () => {
    if (!tagToDelete) return;

    setIsDeleting(tagToDelete);
    const idToDelete = tagToDelete;
    setTagToDelete(null);

    try {
      const result = await deletePegTagAction(idToDelete);
      if (result.success) {
        setTags((prev) => prev.filter((t) => t.id !== idToDelete));
        toast.success("Record deleted");
      } else {
        toast.error("Could not delete record");
      }
    } catch (err) {
      toast.error("System error");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleQuickUpdate = async (
    e: React.MouseEvent,
    oldTag: PegTagData,
    minutes: number,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectingDurationId(null);

    if (liveRate === 0) {
      toast.error("Waiting for live rates...");
      return;
    }

    setIsRegenerating(oldTag.id);

    try {
      const result = await createPegTagAction({
        productName: oldTag.productName,
        costInput: oldTag.costInput,
        margin: oldTag.margin,
        validityMinutes: minutes,
        uiMode: oldTag.protectionMode,
        currentRate: liveRate,
        pegCurrency: oldTag.pegCurrency,
      });

      if (!result.success && result.message === "LIMIT_REACHED") {
        setShowUpgrade(true);
        return;
      }

      if (result.success && result.tag) {
        toast.success(
          `Tag Updated (Valid for ${minutes > 60 ? minutes / 60 + " hours" : minutes + " mins"})`,
        );
        setTags((prev) => [result.tag!, ...prev]);
      } else {
        toast.error("Update failed");
      }
    } catch (err) {
      toast.error("System Error");
    } finally {
      setIsRegenerating(null);
    }
  };

  const handleCardClick = (tagId: string) => {
    router.push(`/verify/${tagId}`);
  };

  const toggleDurationPicker = (e: React.MouseEvent, tagId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (selectingDurationId === tagId) {
      setSelectingDurationId(null);
    } else {
      setSelectingDurationId(tagId);
    }
  };

  const isEmpty = tags.length === 0;

  // ✅ LOGIC: Determine Max Count Display
  const maxCountDisplay = useMemo(() => {
    if (tier === "influencer") return "∞"; // Infinity symbol for Influencers
    if (isPro) return "50";
    return "0";
  }, [tier, isPro]);

  return (
    <>
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        userEmail={userEmail}
      />

      <div className="container mx-auto px-4 md:px-6 py-8 space-y-8 pb-20 animate-in fade-in duration-500">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                Live Inventory
              </h1>
              <p className="text-xs text-slate-400 font-bold mt-1 flex items-center gap-1">
                {isLoadingRate ? (
                  <>Connecting to Market...</>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    USD Rate Active: ₦{liveRate.toLocaleString()}
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isPro ? (
                <>
                  {/* ✅ BADGE LOGIC: Purple for Influencer, Gold for Pro */}
                  {tier === "influencer" ? (
                    <div className="hidden sm:flex items-center gap-2 bg-purple-100 border border-purple-200 text-purple-900 px-4 py-2 rounded-full shadow-sm">
                      <Gem className="h-4 w-4 fill-purple-500 text-purple-600" />
                      <span className="text-xs font-black uppercase tracking-widest">
                        VIP Access
                      </span>
                    </div>
                  ) : (
                    <div className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-yellow-100 to-amber-100 border border-amber-200 text-amber-900 px-4 py-2 rounded-full shadow-sm">
                      <Star className="h-4 w-4 fill-amber-500 text-amber-600" />
                      <span className="text-xs font-black uppercase tracking-widest">
                        Pro Plan
                      </span>
                    </div>
                  )}

                  <Link href="/create">
                    <Button
                      size="sm"
                      className="bg-orange-600 text-white hover:bg-orange-700 rounded-full text-xs font-bold uppercase tracking-widest shadow-md hover:shadow-lg"
                    >
                      <Plus className="h-3 w-3 mr-1" /> New Item
                    </Button>
                  </Link>
                </>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setShowUpgrade(true)}
                  className="bg-slate-900 text-white hover:bg-slate-800 rounded-full text-xs font-bold uppercase tracking-widest shadow-md animate-pulse"
                >
                  <Lock className="h-3 w-3 mr-1 text-orange-400" />
                  Unlock Access
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Total Value Card */}
            <div className="bg-orange-600 rounded-3xl p-6 text-white shadow-xl flex items-center justify-between relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4">
                <TrendingUp className="h-24 w-24" />
              </div>
              <div className="space-y-1 relative z-10">
                <p className="text-[10px] font-black uppercase tracking-widest text-orange-100">
                  Total Replacement Value
                </p>
                <h2 className="text-2xl font-black tracking-tight font-mono">
                  {formatNaira(stats.replacementValue)}
                </h2>
              </div>
              <TrendingUp
                className={cn(
                  "h-6 w-6 relative z-10",
                  isEmpty ? "text-orange-400" : "text-white",
                )}
              />
            </div>

            {/* Active Items Card */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 flex items-center justify-between shadow-sm">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  Tags Used
                </p>
                <div className="flex items-baseline gap-1">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                    {stats.activeCount}
                  </h2>
                  {/* ✅ FIXED: Shows "∞" for Influencers */}
                  <span className="text-sm font-bold text-slate-300">
                    / {maxCountDisplay}
                  </span>
                </div>
              </div>
              <Zap
                className={cn(
                  "h-6 w-6",
                  isEmpty ? "text-slate-300" : "text-orange-500",
                )}
              />
            </div>
          </div>
        </div>

        {/* ... Search / Filter Controls ... */}
        <div
          className={cn(
            "flex flex-col md:flex-row gap-3 transition-opacity",
            isEmpty && "opacity-50 pointer-events-none",
          )}
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search inventory..."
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

        {isEmpty ? (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-6">
            <div className="bg-white p-4 rounded-full shadow-sm">
              <Calculator className="h-8 w-8 text-slate-400" />
            </div>
            <div className="max-w-xs space-y-2">
              <h3 className="text-lg font-bold text-slate-900">
                Start Tracking
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Add your stock to see live replacement costs.
              </p>
            </div>

            {isPro ? (
              <Link href="/create">
                <Button className="h-12 px-8 bg-orange-600 text-white hover:bg-orange-700 rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-orange-100 hover:scale-105 transition-transform">
                  Add First Item <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => setShowUpgrade(true)}
                className="h-12 px-8 bg-slate-900 text-white hover:bg-slate-800 rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg"
              >
                <Crown className="mr-2 h-4 w-4 text-orange-400 fill-orange-400" />
                Unlock 50 Tags
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTags.map((tag) => {
              const statusObj = getValidityStatus(tag.validUntil);
              const isProtected = tag.protectionMode === "protected";
              const isExpired = !statusObj.isValid;
              const isSelecting = selectingDurationId === tag.id;

              let suggestedPrice = 0;
              let priceDiff = 0;
              let isPriceRisk = false;

              if (liveRate > 0 && tag.pegCurrency === "USD") {
                const effectiveRate = isProtected
                  ? liveRate * SAFETY_BUFFER
                  : liveRate;
                const baseCost = tag.costInput * effectiveRate;
                const withMargin = baseCost * (1 + tag.margin / 100);
                suggestedPrice = Math.ceil(withMargin / 100) * 100;

                priceDiff = suggestedPrice - tag.finalPrice;
                isPriceRisk = priceDiff > 0;
              }

              return (
                <div
                  key={tag.id}
                  onClick={() => handleCardClick(tag.id)}
                  className="group cursor-pointer block bg-white border border-slate-200 rounded-3xl p-5 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-50 transition-all active:scale-[0.99] relative overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 relative z-10">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {isProtected ? (
                          <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                        )}
                        <h3
                          className={cn(
                            "font-black text-slate-900 uppercase truncate transition-colors",
                            !isExpired && "group-hover:text-orange-600",
                          )}
                        >
                          {tag.productName}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-400">
                        <span>{tag.id.split("-").pop()}</span>
                        <span>•</span>
                        <span>
                          Input: {tag.pegCurrency === "USD" ? "$" : ""}
                          {tag.costInput.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {liveRate > 0 && tag.pegCurrency === "USD" && (
                      <div className="flex items-center gap-3 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        {!isSelecting && (
                          <div className="text-right">
                            <p className="text-[9px] uppercase font-black text-slate-400">
                              Current Safe Price
                            </p>
                            <p
                              className={cn(
                                "text-sm font-black tabular-nums",
                                isPriceRisk
                                  ? "text-red-600"
                                  : "text-emerald-600",
                              )}
                            >
                              {formatNaira(suggestedPrice)}
                            </p>
                          </div>
                        )}

                        <div
                          className="relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isSelecting ? (
                            <div className="flex items-center gap-1 animate-in slide-in-from-right-2 duration-200">
                              {[
                                { label: "1H", mins: 60 },
                                { label: "24H", mins: 1440 },
                              ].map((opt) => (
                                <Button
                                  key={opt.label}
                                  size="sm"
                                  onClick={(e) =>
                                    handleQuickUpdate(e, tag, opt.mins)
                                  }
                                  className="h-8 px-2.5 text-[10px] font-black bg-slate-900 text-white hover:bg-slate-700"
                                >
                                  {opt.label}
                                </Button>
                              ))}
                              <button
                                onClick={(e) => toggleDurationPicker(e, tag.id)}
                                className="p-1 text-slate-300 hover:text-slate-500"
                              >
                                <XCircle className="h-5 w-5" />
                              </button>
                            </div>
                          ) : (
                            (Math.abs(priceDiff) > 1000 || isExpired) && (
                              <Button
                                size="sm"
                                disabled={isRegenerating === tag.id}
                                onClick={(e) => toggleDurationPicker(e, tag.id)}
                                className={cn(
                                  "h-8 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wide shadow-sm",
                                  isPriceRisk || isExpired
                                    ? "bg-red-100 text-red-700 hover:bg-red-200 border border-red-200"
                                    : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border border-emerald-200",
                                )}
                              >
                                {isRegenerating === tag.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <div className="flex items-center gap-1">
                                    {isExpired ? (
                                      <Clock className="h-3 w-3" />
                                    ) : isPriceRisk ? (
                                      <ArrowUpRight className="h-3 w-3" />
                                    ) : (
                                      <ArrowDownRight className="h-3 w-3" />
                                    )}
                                    {isExpired
                                      ? "Revive"
                                      : isPriceRisk
                                        ? "Update"
                                        : "Safe"}
                                  </div>
                                )}
                              </Button>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-right shrink-0">
                      <div>
                        <p
                          className={cn(
                            "text-lg font-black tabular-nums tracking-tight",
                            isExpired
                              ? "text-slate-300 line-through decoration-2"
                              : "text-slate-900",
                          )}
                        >
                          {formatNaira(tag.finalPrice)}
                        </p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase">
                          {isExpired ? "Expired" : "Locked Price"}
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
