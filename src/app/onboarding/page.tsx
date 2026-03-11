// FX importer onboarding — guided flow (Paystack → Store link → First FX tag).
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import OnboardingClient from "./OnboardingClient";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: merchant } = await supabase
    .from("merchants")
    .select("paystack_public_key, profile_slug, logo_url, business_name, auto_refresh_enabled")
    .eq("id", user.id)
    .single();

  const { data: tags } = await supabase
    .from("price_locks")
    .select("id")
    .eq("merchant_id", user.id)
    .limit(1);

  const paystackConnected = !!((merchant?.paystack_public_key ?? "") as string).trim();
  const storeSlugSet = !!merchant?.profile_slug?.trim();
  const brandingSet = !!(merchant?.logo_url || (merchant?.business_name ?? "").trim());
  const autoRefreshOn = !!merchant?.auto_refresh_enabled;
  const hasFirstTag = (tags?.length ?? 0) > 0;

  const steps = [
    { id: "paystack", title: "Connect Paystack", desc: "Accept card payments and get instant verification. No manual proof checks.", cta: "Connect in Brand Settings", href: "/dashboard", done: paystackConnected },
    { id: "store", title: "Set your store link", desc: "One link for your Instagram bio so buyers can see all your items.", cta: "Set store link", href: "/dashboard", done: storeSlugSet },
    { id: "branding", title: "Add branding", desc: "Logo and business name on your tags. You can also add a short store description for your store page. Look professional.", cta: "Brand settings", href: "/dashboard", done: brandingSet },
    { id: "tag", title: "Create your first FX tag", desc: "Add a product in USD, GBP or EUR. We lock the rate so you don't lose margin.", cta: "Create tag", href: "/create", done: hasFirstTag },
    { id: "autoRefresh", title: "Protect with auto-refresh", desc: "Set auto-refresh rules so unlocked FX tags update automatically when the rate moves against you. We only ever apply a higher rate and never lower your price.", cta: "Configure rules", href: "/dashboard/auto-refresh", done: autoRefreshOn },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const allComplete = completedCount === steps.length;

  return (
    <div className="min-h-screen bg-slate-50 pt-6 pb-12">
      <div className="max-w-lg mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-700">
            ← Dashboard
          </Link>
        </div>
        <div className="mb-8">
          <h1 className="text-xl font-bold text-slate-900">Get set up for FX</h1>
          <p className="text-sm text-slate-500 mt-1">
            Guided flow for merchants who sell in USD/GBP/EUR and settle in NGN.
          </p>
        </div>

        <div className="flex items-center gap-2 mb-6">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                steps[i].done ? "bg-emerald-500" : i <= completedCount ? "bg-orange-500" : "bg-slate-200"
              }`}
              title={`Step ${i + 1}`}
            />
          ))}
        </div>

        <OnboardingClient steps={steps} allComplete={allComplete} />
      </div>
    </div>
  );
}
