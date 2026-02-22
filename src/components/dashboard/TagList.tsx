"use client";

import { useState, useMemo } from "react";
import { Search, CheckCircle2, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { getValidityStatus, type PegTagData } from "@/lib/pegtag";
import { TagListItem } from "./TagListItem";
import { EmptyState } from "./EmptyState";
import { cn } from "@/lib/utils";

interface ConversionStats {
  totalCreated: number;
  convertingCount: number;
  nonConvertingCount: number;
  conversionRate: number;
}

interface TagListProps {
  tags: PegTagData[];
  onTagSelect: (id: string) => void;
  onTagDelete: (e: React.MouseEvent, id: string) => void;
  isDeletingId: string | null;
  businessName?: string | null;
  brandColor?: string | null;
  /** Current oracle rates by peg_currency (for volatility badge) */
  currentRatesByCurrency?: Record<string, number>;
  /** Show stale rate / price change notification (Starter+). Free tier: false. */
  showPriceChangeNotification?: boolean;
  /** Conversion funnel stats (Starter+); surfaced in section header */
  conversionStats?: ConversionStats;
}

export function TagList({
  tags,
  onTagSelect,
  onTagDelete,
  isDeletingId,
  businessName,
  brandColor,
  currentRatesByCurrency = {},
  showPriceChangeNotification = true,
  conversionStats,
}: TagListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "valid" | "expired"
  >("all");

  const filteredTags = useMemo(() => {
    return tags.filter((tag) => {
      const matchesSearch =
        tag.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tag.id.toLowerCase().includes(searchQuery.toLowerCase());
      const validityStatus = getValidityStatus(tag.validUntil);
      const isActuallyActive =
        (tag.status === "ACTIVE" || tag.status == null) && validityStatus.isValid;
      const isEndState =
        tag.status === "PAID" ||
        tag.status === "PENDING_VERIFICATION" ||
        tag.status === "EXPIRED" ||
        tag.status === "DISPUTED" ||
        tag.status === "CANCELLED" ||
        validityStatus.variant === "expired";
      const matchesFilter =
        statusFilter === "all" ||
        (statusFilter === "valid" && isActuallyActive) ||
        (statusFilter === "expired" && isEndState);
      return matchesSearch && matchesFilter;
    });
  }, [tags, searchQuery, statusFilter]);

  const isEmpty = tags.length === 0;
  const hasNoResults = !isEmpty && filteredTags.length === 0;

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Your tags
          </h2>
          <span className="text-[9px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
            Merchant Dashboard
          </span>
        </div>
        {conversionStats && conversionStats.totalCreated > 0 && (
          <div className="flex items-center gap-2 text-[10px] text-slate-500 font-medium">
            <span className="font-mono font-bold text-slate-600 tabular-nums">{conversionStats.totalCreated}</span>
            <span>created</span>
            <span className="text-slate-300">→</span>
            <span className="font-mono font-bold text-emerald-600 tabular-nums flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> {conversionStats.convertingCount} converted
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-mono font-bold text-amber-600 tabular-nums flex items-center gap-1">
              <XCircle className="w-3 h-3" /> {conversionStats.nonConvertingCount} non-converted
            </span>
            <span className="text-slate-400">({conversionStats.conversionRate.toFixed(1)}%)</span>
          </div>
        )}
      </div>
      <div
        className={cn(
          "flex flex-col md:flex-row gap-3 transition-opacity",
          isEmpty && "opacity-50 pointer-events-none",
        )}
      >
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search product or tag ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search tags by product name or tag ID"
            className="pl-10 sm:pl-11 h-11 sm:h-12 bg-white rounded-xl border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-300 font-medium text-sm"
          />
        </div>
        <div className="flex gap-1.5 sm:gap-2 shrink-0">
          {(["all", "valid", "expired"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              aria-pressed={statusFilter === f}
              aria-label={`Filter by ${f} tags`}
              className={cn(
                "px-3 sm:px-5 h-11 sm:h-12 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all duration-200 flex-1 sm:flex-initial",
                statusFilter === f
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-white/90 text-slate-500 border-slate-200/80 hover:border-slate-300 hover:bg-white",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {isEmpty ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <EmptyState />
        </div>
      ) : hasNoResults ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-12 text-center animate-in fade-in duration-300">
          <Search className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-1">
            No tags match
            {searchQuery ? (
              <span className="font-mono text-slate-500"> &quot;{searchQuery}&quot;</span>
            ) : statusFilter !== "all" ? (
              <span className="font-normal text-slate-500"> your filters</span>
            ) : null}
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            {searchQuery ? "Try a different search term." : `No ${statusFilter} tags. Try another filter.`}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
            className="text-sm font-bold text-orange-600 hover:text-orange-700"
          >
            Clear {searchQuery && statusFilter !== "all" ? "search and filters" : searchQuery ? "search" : "filter"}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTags.map((tag, i) => (
            <div
              key={tag.id}
              className="animate-in fade-in slide-in-from-bottom-4 duration-400"
              style={{ animationDelay: `${Math.min(i * 40, 200)}ms`, animationFillMode: "both" }}
            >
              <TagListItem
                tag={tag}
                isDeleting={isDeletingId === tag.id}
                onSelect={onTagSelect}
                onDelete={onTagDelete}
                businessName={businessName}
                brandColor={brandColor}
                currentRatesByCurrency={currentRatesByCurrency}
                showPriceChangeNotification={showPriceChangeNotification}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
