"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

// CTO NOTE: Suspense is required because we read searchParams in a Client Component
export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-slate-50" />}>
      <ErrorContent />
    </Suspense>
  );
}

function ErrorContent() {
  const searchParams = useSearchParams();
  const errorMsg = searchParams.get("error_description");
  const errorCode = searchParams.get("error_code");

  // User-friendly translation of technical errors
  const isExpired =
    errorCode === "otp_expired" || errorMsg?.includes("expired");

  const title = isExpired ? "Link Expired" : "Login Failed";
  const description = isExpired
    ? "For security, login links are only valid for a short time."
    : errorMsg || "We couldn't verify your secure session.";

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 shadow-xl shadow-slate-200/50 rounded-3xl p-8 text-center space-y-6 animate-in zoom-in-95 duration-300">
        {/* Icon */}
        <div className="mx-auto h-16 w-16 bg-red-50 rounded-full flex items-center justify-center mb-2">
          {isExpired ? (
            <RefreshCw className="h-8 w-8 text-red-500" />
          ) : (
            <AlertCircle className="h-8 w-8 text-red-500" />
          )}
        </div>

        {/* Text */}
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-slate-500 font-medium leading-relaxed">
            {description}
          </p>
        </div>

        {/* Action */}
        <div className="pt-2">
          <Link href="/auth">
            <Button className="w-full h-12 bg-slate-900 hover:bg-black text-white rounded-xl font-bold uppercase tracking-widest text-xs">
              <ArrowLeft className="mr-2 h-4 w-4" /> Send New Link
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
