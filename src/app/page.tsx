import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import LandingScreen from "@/screens/Landing";

// Force dynamic because we are checking cookies (Auth)
export const dynamic = "force-dynamic";

// ✅ NEXT.JS 16 FIX: Define Props correctly
interface PageProps {
  searchParams: Promise<{ action?: string }>;
}

export default async function HomePage(props: PageProps) {
  // ✅ NEXT.JS 16 FIX: Await the searchParams before using them
  const searchParams = await props.searchParams;

  // 1. Initialize Supabase (Server-Side)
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

  // 2. Check Authentication
  const { data } = await supabase.auth.getUser();

  // 3. TRAFFIC CONTROL LOGIC
  if (data?.user) {
    // A. If they clicked "New Tag" link (from Header/Dashboard), send to Tool
    if (searchParams?.action === "create") {
      redirect("/create");
    }

    // B. Default: Send logged-in users to their Dashboard
    redirect("/dashboard");
  }

  // 4. GUEST VIEW (Marketing)
  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      {/* The Marketing Content */}
      <LandingScreen />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 mt-20">
        <div className="container mx-auto px-4 text-center space-y-4">
          <p className="text-slate-400 text-sm font-medium">
            &copy; 2026 PegTag Inc. Built for Nigerian Merchants 🇳🇬
          </p>
        </div>
      </footer>
    </main>
  );
}
