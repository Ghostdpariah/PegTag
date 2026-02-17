"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
        <div className="max-w-md w-full rounded-2xl border-2 border-dashed border-amber-200 bg-white p-8 text-center shadow-sm">
          <AlertTriangle className="h-12 w-12 text-amber-600 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h1>
          <p className="text-sm text-slate-600 mb-6">
            We&apos;ve been notified. Please try again.
          </p>
          <Button onClick={reset} className="bg-slate-900 hover:bg-slate-800">
            Try again
          </Button>
        </div>
      </body>
    </html>
  );
}
