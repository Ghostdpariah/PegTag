import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModeToggleProps {
  mode: "protected" | "manual";
  onChange: (mode: "protected" | "manual") => void;
  showRecommended?: boolean;
  paystackDisabled?: boolean;
}

export function ModeToggle({
  mode,
  onChange,
  showRecommended = false,
  paystackDisabled = false,
}: ModeToggleProps) {
  const base =
    "flex-1 flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg py-2.5 sm:py-3 px-2 sm:px-3 text-[11px] sm:text-xs font-bold uppercase tracking-wide min-w-0 outline-none transition-colors focus-visible:ring-2 flex-wrap";

  return (
    <div
      className="flex w-full gap-1 rounded-xl bg-slate-100 p-1"
      role="group"
      aria-label="Protection Mode Selection"
    >
      <button
        type="button"
        onClick={() => !paystackDisabled && onChange("protected")}
        disabled={paystackDisabled}
        aria-pressed={mode === "protected"}
        className={cn(
          base,
          "focus-visible:ring-green-500",
          paystackDisabled && "cursor-not-allowed opacity-50",
          mode === "protected"
            ? "bg-white text-green-700 shadow-sm"
            : "text-slate-500 hover:bg-white/80 hover:text-slate-700",
        )}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-nowrap">FX Protected</span>
        {showRecommended && (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold normal-case text-emerald-700 whitespace-nowrap">
            Recommended
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onChange("manual")}
        aria-pressed={mode === "manual"}
        className={cn(
          base,
          "focus-visible:ring-amber-500",
          mode === "manual"
            ? "bg-white text-amber-700 shadow-sm"
            : "text-slate-500 hover:bg-white/80 hover:text-slate-700",
        )}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-nowrap">Unprotected</span>
      </button>
    </div>
  );
}
