// src/app/s/[slug]/page.tsx
// Public store page: items ready for sale. One URL for link-in-bio (e.g. Instagram).
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatNaira } from "@/lib/pegtag";
import { Tag, ShoppingBag, Shield, Info } from "lucide-react";
import { StorePageViewTracker } from "@/components/StorePageViewTracker";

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
    .select("id, business_name, logo_url, brand_color, store_blurb, trust_score")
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
      payment_method,
      tags ( product_name, product_image_url )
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
  const storeBlurb = (merchant.store_blurb as string | null)?.trim() || null;
  const trustScore = merchant.trust_score != null ? Number(merchant.trust_score) : null;

  return (
    <main className="min-h-screen bg-slate-50 pb-[env(safe-area-inset-bottom)]">
      <StorePageViewTracker merchantId={merchant.id} />
      {/* Store header — safe-area for notched devices */}
      <header
        className="px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-6 text-white"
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
          <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
            {trustScore != null ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white/95">
                  <Shield className="w-3.5 h-3.5" aria-hidden />
                  Trusted seller
                </span>
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold tabular-nums text-white/95">
                  Score {Math.round(trustScore)}
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white/95">
                <Shield className="w-3.5 h-3.5" aria-hidden />
                Protected by PegTag · FX Protected
              </span>
            )}
          </div>
          <h1 className="text-xl font-black tracking-tight text-white drop-shadow-sm">
            {storeName}
          </h1>
          {storeBlurb && (
            <p className="text-sm text-white/90 mt-2 max-w-md leading-relaxed">
              {storeBlurb}
            </p>
          )}
          <p className="text-sm text-white/80 mt-2">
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
            {items.map((lock: { id: string; final_price?: number; payment_method?: string; tags?: { product_name?: string; product_image_url?: string | null } | { product_name?: string; product_image_url?: string | null }[] }) => {
              const tag = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
              const productName = (tag as { product_name?: string })?.product_name ?? "Product";
              const productImageUrl = (tag as { product_image_url?: string | null })?.product_image_url?.trim() || null;
              const price = Number(lock.final_price ?? 0);
              const isPaystack = (lock.payment_method ?? "").toUpperCase() === "PAYSTACK";
              const hasImage = !!productImageUrl;
              const imageSrc = hasImage ? `${supabaseUrl}/storage/v1/object/public/product-images/${productImageUrl}` : null;
              return (
                <li key={lock.id}>
                  <Link
                    href={`/verify/${lock.id}`}
                    className="block rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:border-orange-200 hover:shadow-md hover:ring-2 hover:ring-orange-100 transition-all text-left group relative min-h-[44px] active:scale-[0.98]"
                  >
                    {hasImage ? (
                      <div className="relative w-full aspect-[4/3] bg-slate-100">
                        <Image
                          src={imageSrc!}
                          alt=""
                          fill
                          className="object-cover group-hover:scale-[1.02] transition-transform duration-200"
                          sizes="(max-width: 640px) 100vw, 50vw"
                          unoptimized
                        />
                        {isPaystack && (
                          <span className="absolute top-2 right-2 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 shadow-sm">
                            FX Protected
                          </span>
                        )}
                      </div>
                    ) : (
                      isPaystack && (
                        <span className="absolute top-3 right-3 z-10 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          FX Protected
                        </span>
                      )
                    )}
                    <div className="p-5">
                      <span className="font-bold text-slate-900 block line-clamp-2 group-hover:text-orange-600 transition-colors pr-20">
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
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {items.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 flex items-start gap-3">
            <Shield className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden />
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Protected by PegTag&apos;s Trust Engine
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Fair dispute rules: fake or missing proof doesn&apos;t penalize the merchant.
              </p>
              <Link
                href="https://pegtag.io"
                className="text-[11px] font-medium text-orange-600 hover:underline mt-1 inline-flex items-center gap-1"
              >
                <Info className="w-3 h-3" /> Learn more
              </Link>
            </div>
          </div>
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
