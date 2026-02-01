import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardClient from "./client"; // ✅ We import the client view
import { PegTagData } from "@/lib/pegtag";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
      },
    },
  );

  // 1. Get User
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 2. Security Gate
  if (!user) {
    redirect("/auth");
  }

  // 3. Fetch Data (Server Side)
  const { data: rawTags, error } = await supabase
    .from("price_locks")
    .select("*")
    .eq("user_id", user.id) // ✅ Fetch only YOUR tags
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Dashboard Fetch Error:", error);
  }

  // 4. Transform Data (Snake_case DB -> camelCase Frontend)
  const formattedTags: PegTagData[] = (rawTags || []).map((t) => ({
    id: t.id,
    productName: t.product_name,
    finalPrice: t.final_price,
    costInput: t.input_cost,
    margin: t.margin,
    pegCurrency: t.peg_currency,
    protectionMode: t.ui_mode,
    validUntil: t.valid_until,
    createdAt: t.created_at,
  }));

  // 5. Render Client Component with Data
  return <DashboardClient tags={formattedTags} />;
}
