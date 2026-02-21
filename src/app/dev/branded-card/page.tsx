// Dev-only: Sample tag card with branded logo + color.
// Visit: http://localhost:3000/dev/branded-card

import { redirect } from "next/navigation";
import Link from "next/link";
import { BrandedCardClient } from "./client";

export default function DevBrandedCardPage() {
  if (process.env.NODE_ENV !== "development") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            Branded tag card sample
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Sample card with custom logo and brand color (as merchants see after setting logo + color in Settings).
          </p>
          <Link href="/dev" className="text-xs text-slate-600 hover:underline mt-2 inline-block">
            ← Back to Dev
          </Link>
        </div>
        <BrandedCardClient />
      </div>
    </div>
  );
}
