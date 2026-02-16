// Dev-only: Navigate to verify page with a lock ID. Blocked in production by middleware.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function DevVerifyPage() {
  const router = useRouter();
  const [lockId, setLockId] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = lockId.trim();
    if (id) router.push(`/verify/${id}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-md space-y-6">
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            🔧 Dev Mode — This opens the same page buyers see when they scan the QR code or click the link shared by the merchant.
          </p>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Verify (Buyer) Page</h1>
        <p className="text-sm text-slate-500">
          Create a tag on the dashboard first, then paste its lock ID here (e.g. LOCK-ABC1234567) to preview the buyer experience.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={lockId}
            onChange={(e) => setLockId(e.target.value)}
            placeholder="LOCK-XXXXXXXXXX"
            className="w-full rounded-lg border border-slate-200 px-4 py-3 font-mono text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-orange-600 px-4 py-3 font-bold text-white hover:bg-orange-700 transition-colors"
          >
            Open Verify Page
          </button>
        </form>
        <Link href="/dev" className="text-sm text-slate-500 hover:text-orange-600">
          ← Back to Dev Index
        </Link>
      </div>
    </div>
  );
}
