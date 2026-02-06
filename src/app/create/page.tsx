import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Calculator } from "@/components/Calculator";
import { ArrowLeft, Zap } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
// ✅ IMPORT ADMIN TO CHECK TIER
import { supabaseAdmin } from "@/lib/supabase-admin";

// Protected Route: Server Check
export default async function CreatePage() {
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

  // Security: Kick guests out
  const { data } = await supabase.auth.getUser();
  if (!data?.user) {
    redirect("/auth"); // ✅ Pointing to /auth (Magic Link) for consistency
  }

  // ✅ NEW LOGIC: Check Tier explicitly
  const { data: userLimit } = await supabaseAdmin
    .from("user_limits")
    .select("tier")
    .eq("user_id", data.user.id)
    .single();

  const tier = userLimit?.tier || "free";

  // Influencers and Pros get the "Unlocked" calculator
  const isPro = tier === "pro" || tier === "influencer";

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      {/* 1. Functional Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-50">
        <div className="container mx-auto max-w-lg flex items-center justify-between">
          <Link href="/dashboard">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4 mr-1" /> Back to Dashboard
            </Button>
          </Link>

          {/* Status Badge */}
          {isPro ? (
            <div className="flex items-center gap-1.5 px-2 py-1 bg-orange-50 text-orange-700 rounded-full border border-orange-100">
              <Zap className="h-3 w-3 fill-current" />
              <span className="text-[10px] font-black uppercase tracking-widest">
                {tier === "influencer" ? "VIP Mode" : "Pro Mode"}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-100 text-slate-500 rounded-full border border-slate-200">
              <span className="text-[10px] font-black uppercase tracking-widest">
                Free Mode
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. The Workspace */}
      <div className="container mx-auto max-w-lg px-4 pt-8 animate-in fade-in duration-500">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Generate Price Tag
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            Calculate replacement costs and lock oracle rates.
          </p>
        </div>

        {/* 3. The Calculator Surface */}
        <div className="bg-white rounded-[24px] shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden p-4 sm:p-6">
          {/* ✅ CRITICAL FIX: Pass the isPro prop */}
          <Calculator isPro={isPro} />
        </div>
      </div>
    </div>
  );
}
