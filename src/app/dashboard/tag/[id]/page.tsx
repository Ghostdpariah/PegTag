import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { mapDatabaseToPegTag, type PegTagData } from "@/lib/pegtag";
import { type SubscriptionTier } from "@/lib/tiers";
import { supabaseAdmin } from "@/lib/supabase-admin";
import TagViewClient from "./TagViewClient";

export const dynamic = "force-dynamic";

export default async function DashboardTagPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: lockId } = await params;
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

  const { data: lock, error } = await supabaseAdmin
    .from("price_locks")
    .select(
      `
      *,
      tags (
        product_name,
        input_cost,
        margin,
        peg_currency
      )
    `,
    )
    .eq("id", lockId)
    .eq("merchant_id", user.id)
    .single();

  if (error || !lock?.tags) notFound();

  const tag = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
  const tagData: PegTagData = mapDatabaseToPegTag(lock, tag);

  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("subscription_tier, brand_color, logo_url, business_name")
    .eq("id", user.id)
    .single();

  const tier = (merchant?.subscription_tier as SubscriptionTier) || "free";
  const brandColor = merchant?.brand_color ?? "#ea580c";
  const logoUrl = merchant?.logo_url ?? null;
  const businessName = merchant?.business_name ?? null;

  return (
    <TagViewClient
      tag={tagData}
      merchantTier={tier}
      customLogo={logoUrl}
      customColor={brandColor}
      businessName={businessName}
    />
  );
}
