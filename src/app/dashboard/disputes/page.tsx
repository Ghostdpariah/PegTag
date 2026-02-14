// src/app/dashboard/disputes/page.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DisputesClient from "./client";

export const dynamic = "force-dynamic";

export default async function DisputesPage() {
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

  // Fetch locks requiring verification or disputed
  const { data: locks, error } = await supabase
    .from("price_locks")
    .select(
      `
      *,
      tags ( product_name, peg_currency )
    `,
    )
    .eq("merchant_id", user.id)
    .in("status", ["PENDING_VERIFICATION", "DISPUTED"])
    .order("created_at", { ascending: false });

  if (error) console.error("Disputes Fetch Error:", error);

  const { data: merchant } = await supabase
    .from("merchants")
    .select("manual_proofs_count, manual_disputes_count")
    .eq("id", user.id)
    .single();

  const proofs = Math.max(10, merchant?.manual_proofs_count ?? 0);
  const disputes = merchant?.manual_disputes_count ?? 0;
  const disputesAwayFromRestricted = Math.ceil(
    Math.max(0, 0.4 * proofs - disputes),
  );

  return (
    <DisputesClient
      locks={locks || []}
      merchantId={user.id}
      disputesAwayFromRestricted={disputesAwayFromRestricted}
    />
  );
}
