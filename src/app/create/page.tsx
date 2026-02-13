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

  // Fetch Merchant Tier using Admin (Layer 1)
  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("subscription_tier")
    .eq("id", user.id)
    .single();

  const tier = (merchant?.subscription_tier as SubscriptionTier) || "free";

  return (
    <div className="container mx-auto px-4 py-8 max-w-xl animate-in fade-in duration-500">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">
          New Price Lock
        </h1>
        <p className="text-sm text-slate-500 font-medium">
          Create a secure ledger entry for your product.
        </p>
      </div>

      {/* ✅ FIX: Now interactive because it's wrapped in a Client Component */}
      <CreateClient tier={tier} userEmail={user.email || ""} />
    </div>
  );
}
