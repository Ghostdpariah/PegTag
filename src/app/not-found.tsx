// src/app/not-found.tsx
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Visual 404 Indicator */}
        <div className="relative mx-auto w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-200 rounded-full opacity-20 animate-pulse" />
          <div className="bg-slate-100 p-6 rounded-full">
            <AlertCircle className="w-12 h-12 text-slate-400" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-slate-500 font-medium">
            We couldn't locate the ledger entry or page you are looking for. It
            may have been expired or deleted.
          </p>
        </div>

        <div className="pt-4">
          <Link href="/">
            <Button className="h-12 px-8 bg-slate-900 text-white hover:bg-black rounded-xl font-bold uppercase tracking-widest shadow-lg transition-all active:scale-[0.98]">
              <ArrowLeft className="mr-2 h-4 w-4" /> Return Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
