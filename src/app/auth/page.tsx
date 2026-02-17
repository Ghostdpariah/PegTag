"use client";

import { useState } from "react";
import { Loader2, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase";
import { PegTagLogo } from "@/components/PegTagLogo";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const supabase = createClient();

    // ✅ CTO FIX: robust URL construction
    // 1. Try to use the explicit Env Var (Best for Production)
    // 2. Fallback to window.location.origin (Best for Localhost)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;

    // ✅ CTO FIX: Point directly to /dashboard
    const redirectUrl = `${baseUrl}/auth/callback?next=/dashboard`;

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        throw error;
      }

      setIsSent(true);
      toast.success("Magic Link Sent!");
    } catch (error) {
      console.error(error);
      toast.error("Couldn't send login link. Check your email or try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
      {/* Brand Header */}
      <div className="mb-8 scale-110">
        <PegTagLogo size="lg" />
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100/80 p-6 md:p-8">
        {!isSent ? (
          /* STATE A: LOGIN FORM */
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Merchant Login
              </h1>
              <p className="text-slate-500 font-medium text-sm">
                Enter your email to access your dashboard.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@business.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    inputMode="email"
                    autoComplete="email"
                    className="h-12 pl-11 rounded-xl border-slate-200 bg-slate-50 focus:bg-white transition-all font-bold text-slate-900"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading || !email}
                className="w-full h-12 bg-slate-900 hover:bg-black text-white rounded-xl font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-lg shadow-slate-200"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <span className="flex items-center gap-2">
                    Send Magic Link <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-slate-50">
              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                <ShieldCheck className="h-3 w-3" />
                Secure Passwordless Entry
              </div>
            </div>
          </div>
        ) : (
          /* STATE B: SUCCESS / CHECK EMAIL */
          <div className="text-center space-y-6 py-4 animate-in zoom-in-95 duration-300">
            <div className="h-20 w-20 bg-green-50 text-green-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-inner">
              <Mail className="h-10 w-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900">
                Check your inbox
              </h2>
              <p className="text-slate-500 font-medium text-sm px-4">
                We sent a secure login link to <br />
                <span className="text-slate-900 font-bold">{email}</span>
              </p>
            </div>

            <div className="pt-4">
              <Button
                variant="outline"
                onClick={() => setIsSent(false)}
                className="rounded-xl border-slate-200 text-slate-500 hover:text-slate-900 font-bold"
              >
                Try a different email
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
