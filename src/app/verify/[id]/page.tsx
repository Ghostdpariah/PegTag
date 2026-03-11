// src/app/verify/[id]/page.tsx
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { logViewAction } from "@/app/actions/analytics";
import { supabaseAdmin } from "@/lib/supabase-admin";
import VerifyClient from "./client";

export const dynamic = "force-dynamic";

function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace("₦", "₦ ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data: lock } = await supabaseAdmin
    .from("price_locks")
    .select("final_price, tags ( product_name )")
    .eq("id", id)
    .single();

  if (!lock || !lock.tags) return { title: "Verify Price | PegTag" };
  const tagData = Array.isArray(lock.tags) ? lock.tags[0] : lock.tags;
  const productName = (tagData as { product_name?: string })?.product_name ?? "Price Tag";
  const price = lock.final_price != null ? formatNaira(Number(lock.final_price)) : "";
  const title = `${productName} | PegTag`;
  const description = price ? `Price: ${price} · Lock and pay securely.` : "Verify this price tag and pay securely.";

  const imageUrl = `/verify/${id}/opengraph-image`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: "PegTag Verified Price" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();

  // Use admin client so anyone with the link can view (RLS blocks anon from reading price_locks).
  // Try with quantity_tiers first (B2B bulk); if column missing (pre-migration), fall back without it.
  let { data: lock, error } = await supabaseAdmin
    .from("price_locks")
    .select(
      `
      *,
      tags ( product_name, peg_currency, quantity_tiers ),
      merchants (
        business_name,
        logo_url,
        brand_color,
        paystack_public_key,
        integrity_status,
        bank_name,
        bank_account_number,
        bank_account_name,
        contact_whatsapp
      )
    `,
    )
    .eq("id", id)
    .single();

  if (error) {
    const { data: fallbackLock, error: fallbackError } = await supabaseAdmin
      .from("price_locks")
      .select(
        `
        *,
        tags ( product_name, peg_currency ),
        merchants (
          business_name,
          logo_url,
          brand_color,
          paystack_public_key,
          integrity_status,
          bank_name,
          bank_account_number,
          bank_account_name,
          contact_whatsapp
        )
      `,
      )
      .eq("id", id)
      .single();
    if (fallbackError || !fallbackLock) notFound();
    lock = fallbackLock;
  }

  if (!lock) notFound();
  // Guard: join can return null if tag or merchant was deleted
  if (!lock.tags || !lock.merchants) notFound();

  logViewAction(id).catch(console.error);

  // Claimer cookie: only the buyer who started validity can pay. Others see "Locked by another customer".
  const claimCookie = cookieStore.get("pegtag_claim")?.value;
  const isClaimer = claimCookie === id;

  return <VerifyClient lockData={lock} isClaimer={isClaimer} />;
}
