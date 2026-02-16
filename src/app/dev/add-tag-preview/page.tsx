// Dev-only: Preview "Add tag to product image" flow without creating a tag.
// Visit: http://localhost:3000/dev/add-tag-preview

import { redirect } from "next/navigation";
import Link from "next/link";
import { AddTagPreviewClient } from "./client";

export default function DevAddTagPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            🔧 Dev Preview — Add tag to product image (Starter/Growth)
          </p>
          <p className="text-xs text-amber-700 mt-1">
            Uses mock tag. Click the image icon, pick a product photo, then download.
          </p>
          <Link href="/dev" className="text-xs text-amber-700 hover:underline mt-2 inline-block">
            ← Back to Dev
          </Link>
        </div>
        <AddTagPreviewClient />
      </div>
    </div>
  );
}
