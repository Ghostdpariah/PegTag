"use client";

import { useState, useMemo } from "react";
import { computeFinalPrice } from "@/lib/pricing-formula";
import { type MarginMode } from "@/lib/pricing-formula";
import { formatNaira } from "@/lib/pegtag";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const SAMPLE_USD_RATE = 1680;

export function CalculatorPreview() {
  const [cost, setCost] = useState("1199");
  const [margin, setMargin] = useState("15");
  const [marginMode, setMarginMode] = useState<MarginMode>("on_cost");

  const costNum = parseFloat(cost) || 0;
  const marginNum = parseFloat(margin) || 0;

  const finalPrice = useMemo(() => {
    if (costNum <= 0) return 0;
    if (marginMode === "on_price" && marginNum >= 100) return 0;
    return computeFinalPrice(
      costNum,
      marginNum,
      SAMPLE_USD_RATE,
      true, // isProtected
      false, // includeVat
      marginMode,
    );
  }, [costNum, marginNum, marginMode]);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <SlidersHorizontal className="w-5 h-5 text-primary" />
        <span className="text-xs font-black uppercase tracking-widest text-primary">
          Try the Calculator
        </span>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Cost in, safe price out. Protected rate with margin.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="space-y-2">
          <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Cost (USD)
          </Label>
          <Input
            type="number"
            placeholder="1199"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="font-mono text-lg"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Margin %
          </Label>
          <Input
            type="number"
            placeholder={marginMode === "on_cost" ? "15" : "13"}
            min={marginMode === "on_price" ? 0 : undefined}
            max={marginMode === "on_price" ? 99.99 : undefined}
            value={margin}
            onChange={(e) => setMargin(e.target.value)}
            className="font-mono text-lg"
          />
        </div>
      </div>

      <div className="mb-5 space-y-2">
        <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Profit model
        </Label>
        <div className="flex gap-2 rounded-lg border border-border bg-muted/30 p-2">
          <button
            type="button"
            onClick={() => setMarginMode("on_cost")}
            className={cn(
              "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold text-left transition-colors",
              marginMode === "on_cost"
                ? "bg-background shadow-sm text-foreground border border-border"
                : "text-muted-foreground hover:bg-muted/50",
            )}
          >
            <span className="block font-bold">On cost</span>
            <span className="text-[9px] font-normal opacity-80">Add X% of cost as profit</span>
          </button>
          <button
            type="button"
            onClick={() => setMarginMode("on_price")}
            className={cn(
              "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold text-left transition-colors",
              marginMode === "on_price"
                ? "bg-background shadow-sm text-foreground border border-border"
                : "text-muted-foreground hover:bg-muted/50",
            )}
          >
            <span className="block font-bold">On price</span>
            <span className="text-[9px] font-normal opacity-80">X% of final price is profit</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-primary/5 border border-primary/10 p-4">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
          Your price (NGN)
        </p>
        <p className="text-2xl font-black tabular-nums text-foreground">
          {finalPrice > 0 ? formatNaira(finalPrice) : "—"}
        </p>
      </div>
    </div>
  );
}
