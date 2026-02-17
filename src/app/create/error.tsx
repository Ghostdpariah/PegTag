"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function CreateError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Create page error:", error);
  }, [error]);

  return (
    <div className="container mx-auto px-4 py-16 max-w-md text-center">
      <div className="rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/80 p-8">
        <AlertTriangle className="h-12 w-12 text-amber-600 mx-auto mb-4" />
        <h2 className="text-lg font-bold text-slate-900 mb-2">Something went wrong</h2>
        <p className="text-sm text-slate-600 mb-6">
          We couldn&apos;t load the create page. Please try again.
        </p>
        <Button onClick={reset} className="bg-slate-900 hover:bg-slate-800">
          Try again
        </Button>
      </div>
    </div>
  );
}
