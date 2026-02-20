// Dev-only: See the tag and test Download + Preview (eye) to check how the image will look.
// Visit: http://localhost:3000/dev/download-preview

import { redirect } from "next/navigation";
import Link from "next/link";
import { DownloadPreviewClient } from "./client";

export default function DevDownloadPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            🔧 Download image preview
          </p>
          <p className="text-xs text-amber-700 mt-1">
            Tag below is what users see. Use the <strong>eye icon</strong> to preview the exact image that will be downloaded (check for distortion). Use the download icon to actually save/share.
          </p>
          <Link href="/dev" className="text-xs text-amber-700 hover:underline mt-2 inline-block">
            ← Back to Dev
          </Link>
        </div>
        <DownloadPreviewClient />
      </div>
    </div>
  );
}
