// Dev: preview link-in-bio page (public list of a merchant's tags at /s/[slug])
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function DevLinkInBioPage() {
  const [slug, setSlug] = useState("test");
  const router = useRouter();

  const normalized = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "") || "test";

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-lg space-y-6">
        <Link href="/dev" className="text-sm text-slate-500 hover:text-slate-700">
          ← Dev
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Store / link-in-bio preview</h1>
        <p className="text-sm text-slate-500">
          Public store at <strong>/s/[slug]</strong>: merchant header (logo, name, brand color) + grid of items ready for sale. Enter a merchant&apos;s link name below to open their store.
        </p>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <label className="block text-sm font-medium text-slate-700">Try a link name</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. janeshop"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => router.push(`/s/${normalized}`)}
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
            >
              Open page
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Your link-in-bio URL: <strong className="text-slate-700">{typeof window !== "undefined" ? window.location.origin : ""}/s/{normalized}</strong>
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">To see your tags here:</p>
          <ol className="list-decimal list-inside mt-2 space-y-1 text-amber-800">
            <li>Go to Dashboard → open Brand Settings (gear).</li>
            <li>Set <strong>Your link name</strong> (e.g. <code className="bg-amber-100 px-1 rounded">test</code>). Save.</li>
            <li>Create at least one tag (and keep it ACTIVE).</li>
            <li>Open <Link href="/s/test" className="underline font-medium">/s/test</Link> (or your slug).</li>
          </ol>
        </div>

        <p className="text-sm text-slate-500">
          <Link href={`/s/${normalized}`} className="text-orange-600 hover:underline">
            Go to /s/{normalized} →
          </Link>
        </p>
      </div>
    </div>
  );
}
