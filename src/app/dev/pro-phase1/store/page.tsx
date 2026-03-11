// Dev: Phase 1 store preview — blurb, trust badge, FX pill, Protected by PegTag label.
// Mock data. Approve then we promote to real /s/[slug].
import Link from "next/link";
import Image from "next/image";
import { formatNaira } from "@/lib/pegtag";
import { Tag, ShoppingBag, Shield, Info } from "lucide-react";

const MOCK_MERCHANT = {
  business_name: "Lagos Phones & Gadgets",
  logo_url: null as string | null,
  brand_color: "#0d9488",
  store_blurb: "UK-sourced iPhones and MacBooks. Lagos & Abuja delivery. FX-protected prices.",
  trust_score: 92,
};

const MOCK_ITEMS = [
  { id: "lock-1", product_name: "iPhone 15 Pro Max 256GB", final_price: 2_232_100, payment_method: "PAYSTACK" as const },
  { id: "lock-2", product_name: "MacBook Air M3", final_price: 1_890_000, payment_method: "PAYSTACK" as const },
  { id: "lock-3", product_name: "AirPods Pro (2nd gen)", final_price: 285_000, payment_method: "MANUAL" as const },
  { id: "lock-4", product_name: "Samsung S24 Ultra", final_price: 1_450_000, payment_method: "PAYSTACK" as const },
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export default function DevProPhase1StorePage() {
  const { business_name, logo_url, brand_color, store_blurb, trust_score } = MOCK_MERCHANT;
  const storeName = business_name?.trim() || "Store";

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 1 · Store (dev)</span>
        <Link href="/dev" className="text-xs text-amber-700 hover:underline">← Dev</Link>
      </div>

      <main className="min-h-screen">
        {/* Store header with trust badge + blurb */}
        <header
          className="px-4 pt-8 pb-6 text-white"
          style={{ backgroundColor: brand_color }}
        >
          <div className="max-w-2xl mx-auto flex flex-col items-center text-center">
            {logo_url ? (
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-white/20 shrink-0 mb-3">
                <Image
                  src={`${supabaseUrl}/storage/v1/object/public/logos/${logo_url}`}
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
            {/* Trust badge */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white/95">
                <Shield className="w-3.5 h-3.5" aria-hidden />
                Trusted seller
              </span>
              <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold tabular-nums text-white/95">
                Score {trust_score}
              </span>
            </div>
            <h1 className="text-xl font-black tracking-tight text-white drop-shadow-sm">
              {storeName}
            </h1>
            {store_blurb && (
              <p className="text-sm text-white/90 mt-2 max-w-md leading-relaxed">
                {store_blurb}
              </p>
            )}
            <p className="text-sm text-white/80 mt-2">
              Items ready for sale — tap to lock price & pay
            </p>
          </div>
        </header>

        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MOCK_ITEMS.map((lock) => {
              const isPaystack = lock.payment_method === "PAYSTACK";
              return (
                <li key={lock.id}>
                  <Link
                    href={`/verify/${lock.id}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-orange-200 hover:shadow-md hover:ring-2 hover:ring-orange-100 transition-all text-left group relative"
                  >
                    {isPaystack && (
                      <span className="absolute top-3 right-3 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        FX Protected
                      </span>
                    )}
                    <span className="font-bold text-slate-900 block line-clamp-2 group-hover:text-orange-600 transition-colors pr-20">
                      {lock.product_name}
                    </span>
                    <span className="block text-lg font-black text-slate-800 mt-2 tabular-nums">
                      {formatNaira(lock.final_price)}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold mt-3 text-orange-600"
                      style={{ color: brand_color }}
                    >
                      Lock & pay
                      <span aria-hidden>→</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Protected by PegTag label */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 flex items-start gap-3">
            <Shield className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden />
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Protected by PegTag&apos;s Trust Engine
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Fair dispute rules: fake or missing proof doesn&apos;t penalize the merchant.
              </p>
              <button
                type="button"
                className="text-[11px] font-medium text-orange-600 hover:underline mt-1 flex items-center gap-1"
              >
                <Info className="w-3 h-3" /> Learn more
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 pt-2">
            Powered by{" "}
            <a href="https://pegtag.io" className="text-orange-600 hover:underline font-medium">
              PegTag
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
