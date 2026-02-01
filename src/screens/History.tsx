"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  Calculator,
  ArrowRight,
  TrendingUp,
  Zap,
  Search,
  Trash2,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type PegTagData,
  formatNaira,
  getValidityStatus,
  formatTagDate, // ✅ FIX 1: Renamed from formatTime
} from "@/lib/pegtag";
import { cn } from "@/lib/utils";
import { deletePegTagAction } from "@/app/actions";
import { toast } from "sonner";

interface HistoryProps {
  tags: PegTagData[];
}

export default function HistoryScreen({ tags: initialTags }: HistoryProps) {
  const [tags, setTags] = useState(initialTags);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "valid" | "expired">(
    "all",
  );
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Filter Logic
  const filteredTags = useMemo(() => {
    return tags.filter((tag) => {
      const matchesSearch =
        tag.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tag.id.toLowerCase().includes(searchQuery.toLowerCase());

      const status = getValidityStatus(tag.validUntil);

      // ✅ FIX 2: Check boolean .isValid instead of string comparison
      const matchesFilter =
        statusFilter === "all" ||
        (statusFilter === "valid" && status.isValid) ||
        (statusFilter === "expired" && !status.isValid);

      return matchesSearch && matchesFilter;
    });
  }, [tags, searchQuery, statusFilter]);

  // Stats Logic
  const stats = useMemo(() => {
    const activeTags = tags.filter(
      (t) => getValidityStatus(t.validUntil).isValid,
    );
    return {
      activeCount: activeTags.length,
      totalValue: activeTags.reduce((sum, t) => sum + t.finalPrice, 0),
    };
  }, [tags]);

  const handleDelete = async (e: React.MouseEvent, tagId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Are you sure? This action cannot be undone.")) return;

    setIsDeleting(tagId);
    try {
      const result = await deletePegTagAction(tagId);
      if (result.success) {
        setTags((prev) => prev.filter((t) => t.id !== tagId));
        toast.success("Record deleted from ledger");
      } else {
        toast.error("Could not delete record");
      }
    } catch (err) {
      toast.error("System error during deletion");
    } finally {
      setIsDeleting(null);
    }
  };

  // Empty State
  if (tags.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[32px] p-12 max-w-md w-full space-y-6">
          <div className="bg-slate-50 h-16 w-16 rounded-full flex items-center justify-center mx-auto">
            <Calculator className="h-8 w-8 text-slate-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
              Ledger Empty
            </h2>
            <p className="text-sm text-slate-500 font-medium">
              You haven't generated any price tags yet.
            </p>
          </div>
          <Link href="/" className="block">
            <Button className="w-full h-12 rounded-xl font-black uppercase shadow-lg shadow-slate-100 hover:shadow-xl transition-all">
              Create First Tag <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      {/* 1. Dashboard Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl flex items-center justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform">
            <TrendingUp className="h-24 w-24" />
          </div>
          <div className="space-y-1 relative z-10">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Active Value
            </p>
            <h2 className="text-2xl font-black tracking-tight">
              {formatNaira(stats.totalValue)}
            </h2>
          </div>
          <TrendingUp className="h-6 w-6 text-green-400 relative z-10" />
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Active Tags
            </p>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {stats.activeCount}{" "}
              <span className="text-sm text-slate-400 font-bold">Live</span>
            </h2>
          </div>
          <Zap className="h-6 w-6 text-blue-500" />
        </div>
      </div>

      {/* 2. Controls */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by product or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-11 h-12 bg-white rounded-xl border-slate-200 focus:ring-slate-900"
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
                  ? "bg-slate-900 text-white border-slate-900 shadow-md"
                  : "bg-white text-slate-500 border-slate-200 hover:border-slate-300",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* 3. The List */}
      <div className="space-y-3">
        {filteredTags.length === 0 ? (
          <div className="py-20 text-center text-slate-400 font-medium bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
            No records match your search.
          </div>
        ) : (
          filteredTags.map((tag) => {
            const status = getValidityStatus(tag.validUntil);
            const isProtected = tag.protectionMode === "protected";
            const isExpired = !status.isValid; // ✅ FIX 3: Check property

            return (
              <Link
                key={tag.id}
                href={`/verify/${tag.id}`}
                className="group block bg-white border border-slate-200 rounded-3xl p-5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-50 transition-all active:scale-[0.99] relative overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
                  {/* Left: Info */}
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
                          !isExpired && "group-hover:text-blue-600",
                        )}
                      >
                        {tag.productName}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-400">
                      <span>{tag.id.split("-").pop()}</span>
                      <span>•</span>
                      <span>{tag.pegCurrency}</span>
                    </div>
                  </div>

                  {/* Middle: Validity Badge */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5",
                        // ✅ FIX 4: Use the color prop from the helper
                        status.color,
                      )}
                    >
                      {status.isValid ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {/* ✅ FIX 5: Use label prop */}
                      <span>{status.label}</span>
                    </div>

                    {/* Delete Action */}
                    <button
                      onClick={(e) => handleDelete(e, tag.id)}
                      disabled={isDeleting === tag.id}
                      className="p-3 -mr-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all z-10"
                      title="Delete Record"
                    >
                      {isDeleting === tag.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* Right: Price */}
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
                        {/* ✅ FIX 6: Use correct format function */}
                        {formatTagDate(tag.createdAt)}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-200 group-hover:text-blue-400 transition-colors" />
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
