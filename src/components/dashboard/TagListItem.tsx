"use client";

import { ShieldCheck, AlertTriangle, Trash2, Loader2 } from "lucide-react";
import { formatNaira, getValidityStatus, type PegTagData } from "@/lib/pegtag";
import { cn } from "@/lib/utils";

interface TagListItemProps {
  tag: PegTagData;
  isDeleting: boolean;
  onSelect: (id: string) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
  businessName?: string | null;
  brandColor?: string | null;
}

export function TagListItem({
  tag,
  isDeleting,
  onSelect,
  onDelete,
  businessName,
  brandColor,
}: TagListItemProps) {
  const status = getValidityStatus(tag.validUntil);
  const accentColor = status.isValid
    ? brandColor || "#10b981"
    : "#94a3b8";

  return (
    <div
      onClick={() => onSelect(tag.id)}
      className={cn(
        "group cursor-pointer bg-white border rounded-xl overflow-hidden transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 active:scale-[0.995]",
        "hover:shadow-md hover:border-slate-300",
        "relative border-slate-200/80",
      )}
    >
      {/* Accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
        style={{ backgroundColor: accentColor }}
      />
      {/* Receipt-style perforation hint */}
      <div className="absolute left-0 top-0 bottom-0 w-6 flex flex-col justify-around opacity-20 pointer-events-none">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="w-1 h-1 rounded-full bg-slate-400 ml-2" />
        ))}
      </div>

      <div className="flex-1 min-w-0 pl-6 sm:pl-5 py-5">
        <div className="flex items-center gap-2 mb-1">
          {tag.protectionMode === "protected" ? (
            <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
          )}
          <h3 className="font-black text-slate-900 uppercase truncate text-sm tracking-tight">
            {businessName ? `${businessName} — ${tag.productName}` : tag.productName}
          </h3>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-400 tracking-wide flex-wrap">
          <span className="bg-slate-100 px-2 py-1 rounded-md text-slate-600 font-mono">
            #{tag.id.split("-").pop()}
          </span>
          <span className="text-slate-300">|</span>
          <span>Input: {tag.costInput.toLocaleString()}</span>
          {tag.trustScoreSnapshot != null && (
            <>
              <span className="text-slate-300">|</span>
              <span className="flex items-center gap-1 text-emerald-600">
                <ShieldCheck className="h-3 w-3" />
                Trust {Math.round(tag.trustScoreSnapshot)}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6 text-right px-5 pb-5 sm:pb-0 sm:py-0">
        <div>
          <p className="text-xl font-black font-mono tabular-nums tracking-tight text-slate-900">
            {formatNaira(tag.finalPrice)}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {status.label}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(e, tag.id);
          }}
          disabled={isDeleting}
          className="p-2.5 rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all duration-200 border border-transparent hover:border-red-100"
        >
          {isDeleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
