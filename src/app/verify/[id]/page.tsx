// src/app/verify/[id]/page.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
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

  // 1. Fetch Liability (Lock) joined with Asset (Tag) and Merchant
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

  return <VerifyClient lockData={lock} />;
}
