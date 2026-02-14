import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState() {
  return (
    <div className="relative rounded-3xl p-16 flex flex-col items-center text-center overflow-hidden border-2 border-dashed border-slate-200/80 bg-white/60 backdrop-blur">
      {/* Geometric abstract background */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-24 -right-24 w-64 h-64 rounded-full border-2 border-orange-200/40"
          style={{ transform: "rotate(-15deg)" }}
        />
        <div
          className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full border-2 border-slate-200/60"
          style={{ transform: "rotate(25deg)" }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-2xl border border-orange-100/80 rotate-12"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-orange-50/30 via-transparent to-slate-50/50" />
      </div>

      <div className="relative z-10 flex flex-col items-center space-y-6 max-w-sm">
        <div className="w-20 h-20 rounded-2xl bg-slate-900 flex items-center justify-center shadow-xl">
          <span className="text-3xl font-black font-mono text-white">0</span>
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">
            Ledger Empty
          </h3>
          <p className="text-sm text-slate-500 font-medium">
            Create your first price lock to start tracking FX-protected prices.
          </p>
        </div>
        <Link href="/create">
          <Button className="bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl h-12 px-8 shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 transition-shadow">
            <Plus className="h-4 w-4 mr-2" /> Create Lock
          </Button>
        </Link>
      </div>
    </div>
  );
}
