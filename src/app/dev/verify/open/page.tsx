// Dev-only: Redirect to the most recent lock's verify page. One-click to see buyer view.
import { redirect } from "next/navigation";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function DevVerifyOpenPage() {
  const { data: lock } = await supabaseAdmin
    .from("price_locks")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (lock?.id) redirect(`/verify/${lock.id}`);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 flex items-center justify-center">
      <div className="mx-auto max-w-md space-y-6 text-center">
        <h1 className="text-xl font-bold text-slate-900">No locks yet</h1>
        <p className="text-sm text-slate-500">
          Create a tag on the dashboard first. Then you can use this link to view the buyer page.
        </p>
        <div className="flex flex-col gap-3">
          <Link
            href="/dashboard"
            className="rounded-xl bg-orange-600 px-4 py-3 font-bold text-white hover:bg-orange-700 transition-colors"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/dev/verify"
            className="text-sm text-slate-500 hover:text-orange-600"
          >
            Or paste a lock ID manually
          </Link>
          <Link href="/dev" className="text-sm text-slate-400 hover:text-slate-600">
            ← Back to Dev Index
          </Link>
        </div>
      </div>
    </div>
  );
}
