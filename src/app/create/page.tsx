import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { type SubscriptionTier } from "@/lib/tiers";
import CreateClient from "./client"; // ✅ We import the new Client Wrapper

export default async function CreateTagPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  // Fetch Merchant Tier + Branding + Bank Details + Paystack (Layer 1)
  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("subscription_tier, brand_color, logo_url, business_name, bank_name, bank_account_number, bank_account_name, paystack_public_key")
    .eq("id", user.id)
    .single();

  const tier = (merchant?.subscription_tier as SubscriptionTier) || "free";
  const brandColor = merchant?.brand_color || "#ea580c";
  const logoUrl = merchant?.logo_url || null;
  const businessName = merchant?.business_name ?? null;
  const hasBankDetails = !!(
    merchant?.bank_name &&
    merchant?.bank_account_number &&
    merchant?.bank_account_name
  );
  const paystackConfigured = !!((merchant?.paystack_public_key ?? "") as string).trim();
  const currentBank = {
    bank_name: merchant?.bank_name ?? null,
    bank_account_number: merchant?.bank_account_number ?? null,
    bank_account_name: merchant?.bank_account_name ?? null,
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] max-w-xl animate-in fade-in duration-300">
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight">
          Create Price Tag
        </h1>
        <p className="text-sm text-slate-500 font-medium">
          Core inputs always visible; Advanced (VAT, branding, negotiable) in a collapsible section.
        </p>
      </div>

      <CreateClient
        tier={tier}
        userEmail={user.email || ""}
        brandColor={brandColor}
        customLogo={logoUrl}
        businessName={businessName}
        hasBankDetails={hasBankDetails}
        paystackConfigured={paystackConfigured}
        currentBank={currentBank}
      />
    </div>
  );
}
