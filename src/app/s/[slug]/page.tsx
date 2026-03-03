// src/app/s/[slug]/page.tsx
// Public store page: items ready for sale. One URL for link-in-bio (e.g. Instagram).
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatNaira } from "@/lib/pegtag";
import { Tag, ShoppingBag } from "lucide-react";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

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
    title: `${name} · Store | PegTag`,
    description: `Items ready for sale from ${name}. Lock a price and pay on PegTag.`,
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
    .select("id, business_name, logo_url, brand_color")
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
  const brandColor = (merchant.brand_color as string) || "#ea580c";
  const logoUrl = merchant.logo_url as string | null;

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Store header */}
      <header
        className="px-4 pt-8 pb-6 text-white"
        style={{ backgroundColor: brandColor }}
      >
        <div className="max-w-2xl mx-auto flex flex-col items-center text-center">
          {logoUrl ? (
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-white/20 shrink-0 mb-3">
              <Image
                src={`${supabaseUrl}/storage/v1/object/public/logos/${logoUrl}`}
                alt=""
                fill
                className="object-contain p-1"
                sizes="64px"
                unoptimized
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mb-3 shrink-0">
              <Tag className="w-8 h-8 text-white/90" aria-hidden />
            </div>
          )}
          <h1 className="text-xl font-black tracking-tight text-white drop-shadow-sm">
            {storeName}
          </h1>
          <p className="text-sm text-white/90 mt-1">
            Items ready for sale — tap to lock price & pay
          </p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {items.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-7 h-7 text-slate-400" aria-hidden />
            </div>
            <p className="text-base font-semibold text-slate-700">No items for sale right now</p>
            <p className="text-sm text-slate-500 mt-2 max-w-xs mx-auto">
              Check back later or ask {storeName} for the direct link to a product.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.map((lock: { id: string; final_price?: number; tags?: { product_name?: string } | { product_name?: string }[] }) => {
              const tag = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
              const productName = (tag as { product_name?: string })?.product_name ?? "Product";
              const price = Number(lock.final_price ?? 0);
              return (
                <li key={lock.id}>
                  <Link
                    href={`/verify/${lock.id}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-orange-200 hover:shadow-md hover:ring-2 hover:ring-orange-100 transition-all text-left group"
                  >
                    <span className="font-bold text-slate-900 block line-clamp-2 group-hover:text-orange-600 transition-colors">
                      {productName}
                    </span>
                    <span className="block text-lg font-black text-slate-800 mt-2 tabular-nums">
                      {formatNaira(price)}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold mt-3 text-orange-600"
                      style={{ color: brandColor }}
                    >
                      Lock & pay
                      <span aria-hidden>→</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-center text-xs text-slate-400 pt-2">
          Powered by{" "}
          <a href="https://pegtag.io" className="text-orange-600 hover:underline font-medium">
            PegTag
          </a>
        </p>
      </div>
    </main>
  );
}
