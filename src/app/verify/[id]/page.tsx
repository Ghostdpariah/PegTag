// src/app/verify/[id]/page.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { logViewAction } from "@/app/actions/analytics";
import VerifyClient from "./client";

export const dynamic = "force-dynamic";

export default async function VerifyPage({
  params,
}: {
  params: { id: string };
}) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const { data: lock, error } = await supabase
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
        bank_account_name
      )
    `,
    )
    .eq("id", params.id)
    .single();

  if (error || !lock) notFound();

  logViewAction(params.id).catch(console.error);

  // Claimer cookie: only the buyer who started validity can pay. Others see "Locked by another customer".
  const claimCookie = cookieStore.get("pegtag_claim")?.value;
  const isClaimer = claimCookie === params.id;

  return <VerifyClient lockData={lock} isClaimer={isClaimer} />;
}
