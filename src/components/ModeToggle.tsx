import { ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModeToggleProps {
  mode: "protected" | "manual";
  onChange: (mode: "protected" | "manual") => void;
  /** Override labels for paid tiers: Paystack vs Manual Transfer */
  protectedLabel?: string;
  manualLabel?: string;
}

export function ModeToggle({
  mode,
  onChange,
  protectedLabel = "Auto-Peg (FX)",
  manualLabel = "Manual Override",
}: ModeToggleProps) {
  return (
    <div
      className="bg-slate-100 p-1 rounded-xl inline-flex relative shadow-inner w-full"
      role="group"
      aria-label="Protection Mode Selection"
    >
      {/* Option 1: Auto-Peg (Green = Safe) */}
      <button
        type="button"
        onClick={() => onChange("protected")}
        aria-pressed={mode === "protected"}
        className={cn(
          "relative flex-1 flex items-center justify-center gap-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 ease-out outline-none focus-visible:ring-2 focus-visible:ring-green-500",
          "py-3 px-4",
          mode === "protected"
            ? "bg-white text-green-700 shadow-sm ring-1 ring-green-100/50"
            : "text-slate-400 hover:text-slate-600 hover:bg-white/70",
        )}
      >
        <ShieldCheck className="h-4 w-4" />
        <span>{protectedLabel}</span>

        {/* The Nudge: Only show if user is risking it in Manual Mode */}
        {mode === "manual" && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 shadow-sm" />
          </span>
        )}
      </button>

      {/* Option 2: Manual Override (Amber = Caution) */}
      <button
        type="button"
        onClick={() => onChange("manual")}
        aria-pressed={mode === "manual"}
        className={cn(
          "flex-1 flex items-center justify-center gap-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 ease-out outline-none focus-visible:ring-2 focus-visible:ring-amber-500",
          "py-3 px-4",
          mode === "manual"
            ? "bg-white text-amber-700 shadow-sm ring-1 ring-amber-100/50"
            : "text-slate-400 hover:text-slate-600 hover:bg-white/70",
        )}
      >
        <SlidersHorizontal className="h-4 w-4" />
        <span>{manualLabel}</span>
      </button>
    </div>
  );
}
