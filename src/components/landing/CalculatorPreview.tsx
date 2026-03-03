"use client";

import { useState, useMemo } from "react";
import { computeFinalPrice } from "@/lib/pricing-formula";
import { formatNaira } from "@/lib/pegtag";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SlidersHorizontal } from "lucide-react";

const SAMPLE_USD_RATE = 1680;

export function CalculatorPreview() {
  const [cost, setCost] = useState("1199");
  const [margin, setMargin] = useState("15");

  const costNum = parseFloat(cost) || 0;
  const marginNum = parseFloat(margin) || 0;

  const finalPrice = useMemo(() => {
    if (costNum <= 0) return 0;
    return computeFinalPrice(
      costNum,
      marginNum,
      SAMPLE_USD_RATE,
      true, // isProtected
      false, // includeVat
      "on_cost",
    );
  }, [costNum, marginNum]);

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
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
            placeholder="15"
            value={margin}
            onChange={(e) => setMargin(e.target.value)}
            className="font-mono text-lg"
          />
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
