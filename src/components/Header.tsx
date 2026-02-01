import Link from "next/link";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { PegTagLogo } from "./PegTagLogo";
import { LayoutDashboard, LogOut, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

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

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Left: Branding */}
        {/* Smart Link: Goes to Dashboard if logged in, Home if guest */}
        <Link
          href={user ? "/dashboard" : "/"}
          className="hover:opacity-80 transition-opacity"
        >
          <PegTagLogo size="md" />
        </Link>

        {/* Right: Navigation */}
        <nav className="flex items-center gap-4">
          {user ? (
            /* --- 🟢 AUTHENTICATED (MERCHANT) VIEW --- */
            <>
              {/* 1. Dashboard Link */}
              <Link href="/dashboard">
                <Button
                  variant="ghost"
                  className="text-slate-600 hover:text-slate-900 font-bold hidden sm:flex gap-2"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Button>
              </Link>

              {/* 2. Create Action (Primary) */}
              <Link href="/create">
                <Button
                  size="sm"
                  className="bg-orange-600 hover:bg-orange-700 text-white rounded-full font-bold uppercase text-[10px] tracking-widest shadow-md"
                >
                  <Plus className="h-3 w-3 sm:mr-1" />
                  <span className="hidden sm:inline">New Tag</span>
                </Button>
              </Link>

              {/* 3. User Identity & Logout */}
              <div className="h-6 w-[1px] bg-slate-200 mx-1" />

              <div className="flex items-center gap-3">
                {/* Avatar / Email */}
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-[10px] font-black text-slate-900 uppercase leading-none">
                    Merchant
                  </span>
                  <span className="text-[9px] text-slate-400 font-medium truncate max-w-[100px]">
                    {user.email?.split("@")[0]}
                  </span>
                </div>

                {/* Logout Form */}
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
            /* --- ⚪ GUEST VIEW --- */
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
