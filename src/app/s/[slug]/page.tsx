// src/app/s/[slug]/page.tsx
// Public link-in-bio page: one URL lists all active tags for a merchant (e.g. for Instagram bio).
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatNaira } from "@/lib/pegtag";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalized = slug?.toLowerCase().replace(/[^a-z0-9-]/g, "") || "";
  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("business_name")
    .eq("profile_slug", normalized)
    .single();
  const name = merchant?.business_name || "Store";
  return {
    title: `${name} · Price tags | PegTag`,
    description: `View and lock prices for ${name} on PegTag.`,
  };
}

export default async function LinkInBioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalized = slug?.toLowerCase().replace(/[^a-z0-9-]/g, "") || "";
  if (!normalized) notFound();

  const { data: merchant, error: merchantError } = await supabaseAdmin
    .from("merchants")
    .select("id, business_name")
    .eq("profile_slug", normalized)
    .single();

  if (merchantError || !merchant) notFound();

  const { data: locks, error: locksError } = await supabaseAdmin
    .from("price_locks")
    .select(
      `
      id,
      final_price,
      status,
      valid_until,
      tags ( product_name )
    `,
    )
    .eq("merchant_id", merchant.id)
    .eq("status", "ACTIVE")
    .order("created_at", { ascending: false })
    .limit(50);

  if (locksError) notFound();

  const now = new Date().toISOString();
  const items = (locks || []).filter((l: { valid_until?: string }) => {
    const until = l.valid_until;
    if (!until) return true;
    return until > now;
  });

  const storeName = merchant.business_name?.trim() || "Store";

  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-900">{storeName}</h1>
          <p className="text-sm text-slate-500 mt-1">Price tags — tap one to lock & pay</p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            <p className="text-sm">No active tags right now.</p>
            <p className="text-xs mt-2">Check back later or ask for the direct link to a product.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((lock: { id: string; final_price?: number; tags?: { product_name?: string } | { product_name?: string }[] }) => {
              const tag = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
              const productName = (tag as { product_name?: string })?.product_name ?? "Product";
              const price = Number(lock.final_price ?? 0);
              return (
                <li key={lock.id}>
                  <Link
                    href={`/verify/${lock.id}`}
                    className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-orange-200 hover:shadow-md transition-all text-left"
                  >
                    <span className="font-semibold text-slate-900">{productName}</span>
                    <span className="block text-sm text-slate-500 mt-0.5">{formatNaira(price)}</span>
                    <span className="text-xs text-orange-600 font-medium mt-1 inline-block">Lock price →</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-center text-xs text-slate-400">
          Powered by <a href="https://pegtag.io" className="text-orange-600 hover:underline">PegTag</a>
        </p>
      </div>
    </main>
  );
}
