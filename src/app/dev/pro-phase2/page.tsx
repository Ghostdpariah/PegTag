// Dev: Phase 2 (Product images) — index. Review store + create flow; then we promote to codebase.
import Link from "next/link";

export default function DevProPhase2IndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">Phase 2: Product Images</h1>
          <Link href="/dev" className="text-sm text-slate-500 hover:underline">← Dev</Link>
        </div>
        <p className="text-sm text-slate-600">
          Schema: <code className="bg-slate-200 px-1 rounded">tags.product_image_url</code>. Review store display and create flow. When you approve, we add migration + wire to real create/store.
        </p>
        <ul className="space-y-3">
          <li>
            <Link
              href="/dev/pro-phase2/store"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Store page (with product images)
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Cards show product image when present; fallback to text-only card when no image
            </p>
          </li>
          <li>
            <Link
              href="/dev/pro-phase2/create"
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-orange-200 hover:shadow-md transition-all font-medium text-slate-800"
            >
              Create flow (optional product image)
            </Link>
            <p className="text-xs text-slate-500 mt-1 ml-4">
              Optional upload in create flow; &quot;Add image later&quot; when skipped
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}
