// src/components/Header.tsx
import Link from "next/link";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { PegTagLogo } from "./PegTagLogo";
import {
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldCheck,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function Header() {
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

  const { data } = await supabase.auth.getUser();
  const user = data?.user;

  let isFree = true;
  if (user) {
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();
    if (merchant && merchant.subscription_tier !== "free") isFree = false;
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href={user ? "/dashboard" : "/"}
          className="hover:opacity-80 transition-opacity"
        >
          <PegTagLogo size="md" />
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4">
          {user ? (
            <>
              {isFree && (
                <Link href="/pricing" className="hidden sm:block">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-orange-200 text-orange-700 hover:bg-orange-50 font-bold text-xs uppercase tracking-wide"
                  >
                    <Crown className="h-3 w-3 mr-1" /> Upgrade
                  </Button>
                </Link>
              )}

              <Link href="/dashboard">
                <Button
                  variant="ghost"
                  className="text-slate-600 hover:text-slate-900 font-bold hidden sm:flex gap-2"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Button>
              </Link>

              <Link href="/create">
                <Button
                  size="sm"
                  className="bg-orange-600 hover:bg-orange-700 text-white rounded-full font-bold uppercase text-[10px] tracking-widest shadow-md"
                >
                  <Plus className="h-3 w-3 sm:mr-1" />
                  <span className="hidden sm:inline">New Lock</span>
                </Button>
              </Link>

              <div className="flex items-center gap-3 ml-2">
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    className="p-2 rounded-full bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors border border-slate-100"
                    title="Sign Out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-100 rounded-full">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
                  Oracle Live
                </span>
              </div>
              <Link href="/auth">
                <Button className="bg-slate-900 hover:bg-black text-white rounded-xl font-bold uppercase text-xs tracking-wide">
                  Merchant Login
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
