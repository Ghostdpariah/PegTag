// src/app/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  ShieldCheck,
  TrendingUp,
  Zap,
  Lock,
  Activity,
  Database,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PricingTable } from "@/components/PricingTable";
import { PegTagLogo } from "@/components/PegTagLogo";

// Force dynamic because we are checking cookies (Auth)
export const dynamic = "force-dynamic";

export default async function HomePage() {
  // 1. Initialize Supabase (Server-Side)
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  // 2. Check Authentication & Redirect logic
  const { data } = await supabase.auth.getUser();
  if (data?.user) {
    redirect("/dashboard");
  }

  // 3. Render Guest Landing Page (SaaS Infrastructure Positioning)
  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-orange-100 selection:text-orange-900">
      {/* 1. HERO SECTION: The Infrastructure Pitch */}
      <header className="relative overflow-hidden bg-slate-900 pt-16 pb-32 lg:pt-32 lg:pb-48">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute right-0 top-0 w-[500px] h-[500px] bg-orange-600 rounded-full blur-[128px] -translate-y-1/2 translate-x-1/2" />
          <div className="absolute left-0 bottom-0 w-[500px] h-[500px] bg-emerald-600 rounded-full blur-[128px] translate-y-1/2 -translate-x-1/2" />
        </div>

        <div className="container mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold uppercase tracking-widest mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Activity className="w-3 h-3 text-emerald-500" />
            <span>The Behavioral Economy is Live</span>
          </div>

          <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tight mb-6 leading-[1.1] max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-1000">
            Stop Negotiating. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-200">
              Start Enforcing.
            </span>
          </h1>

          <p className="text-lg text-slate-400 font-medium max-w-2xl mx-auto mb-10 leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
            PegTag is the <strong>Intelligence Layer</strong> for social
            commerce. We replace chaotic DMs with immutable price locks,
            automated integrity scoring, and bank-grade payment verification.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
            <Link href="/auth">
              <Button className="h-14 px-8 bg-orange-600 hover:bg-orange-700 text-white rounded-full font-bold text-lg uppercase tracking-wide shadow-xl shadow-orange-900/20 transition-all hover:scale-105">
                Secure Your Ledger
              </Button>
            </Link>
            <Link href="#pricing">
              <Button
                variant="outline"
                className="h-14 px-8 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white rounded-full font-bold text-lg uppercase tracking-wide"
              >
                View Enterprise Tiers
              </Button>
            </Link>
          </div>
        </div>

        {/* Dashboard Preview / Trust Signal */}
        <div className="container mx-auto px-4 mt-16 lg:mt-24">
          <div className="bg-slate-950 rounded-t-3xl border border-slate-800 p-2 shadow-2xl max-w-5xl mx-auto opacity-90">
            <div className="bg-slate-900 rounded-t-2xl border-b border-slate-800 p-4 flex items-center gap-4">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/50" />
                <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50" />
              </div>
              <div className="h-6 w-64 bg-slate-800 rounded-md flex items-center px-3 text-[10px] text-slate-500 font-mono">
                <Lock className="w-3 h-3 mr-2" /> pegtag.com.ng/dashboard
              </div>
            </div>
            {/* Abstract UI Representation */}
            <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-6 opacity-50 pointer-events-none select-none">
              <div className="bg-slate-800 h-32 rounded-xl"></div>
              <div className="bg-slate-800 h-32 rounded-xl"></div>
              <div className="bg-slate-800 h-32 rounded-xl"></div>
              <div className="bg-slate-800 h-64 rounded-xl md:col-span-2"></div>
              <div className="bg-slate-800 h-64 rounded-xl"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700 p-6 rounded-2xl text-center">
                <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                <h3 className="text-white font-bold text-xl">
                  System Operational
                </h3>
                <p className="text-slate-400 text-sm mt-1">
                  Join 5,000+ Merchants protecting revenue.
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 2. THE PROBLEM (Volatility) */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight mb-4">
              The "DM for Price" Era is Over.
            </h2>
            <p className="text-slate-500 text-lg">
              Manual negotiation destroys trust and leaks revenue. PegTag
              introduces the <strong>Behavioral Economy</strong>, where prices
              are locked, buyers are vetted, and payments are guaranteed.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center mb-6">
                <Zap className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-3">
                Anti-Griefing Friction
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                We assign every buyer a Risk Score. High-risk bots face smart
                Captchas, while real buyers get a seamless checkout. Stop
                wasting time on window shoppers.
              </p>
            </div>
            <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
              <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-6">
                <Database className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-3">
                Immutable Ledgers
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Once a price is locked, it's written to the blockchain-grade
                ledger. No more "I thought it was cheaper." We provide the
                evidence trail you need.
              </p>
            </div>
            <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
              <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-3">
                Trust Scoring
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Good behavior earns you a higher Trust Score. Bad behavior
                (rejecting valid proofs) restricts your account. We automate
                integrity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PRICING SECTION (Strict Implementation) */}
      <section
        id="pricing"
        className="py-24 bg-slate-900 text-white overflow-hidden"
      >
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-orange-500 font-bold tracking-widest uppercase text-xs">
              Infrastructure Costs
            </span>
            <h2 className="text-4xl font-black mt-2 mb-6">
              Select Your Capacity
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Start with the Free Trial to test the ledger. Upgrade to Starter
              or Growth to unlock Paystack automation, increased volumes, and
              custom branding.
            </p>
          </div>

          {/* CLIENT COMPONENT WRAPPER FOR PRICING TABLE */}
          <div className="bg-white rounded-3xl p-1 overflow-hidden shadow-2xl">
            <PricingClientWrapper />
          </div>

          <div className="mt-12 text-center">
            <p className="text-slate-500 text-sm font-medium">
              <Globe className="w-4 h-4 inline-block mr-1.5" />
              Prices in NGN. Enterprise SLAs available for high-volume
              aggregators.
            </p>
          </div>
        </div>
      </section>

      {/* 4. FOOTER / LEGAL */}
      <footer className="bg-white border-t border-slate-200 py-16">
        <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div>
            <PegTagLogo size="lg" />
            <p className="text-slate-400 text-xs font-medium mt-4 max-w-xs">
              The Intelligence Layer for Social Commerce. <br />
              &copy; 2026 PegTag Infrastructure Ltd.
            </p>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-100 px-4 py-2 rounded-xl mb-4">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                Neutral Infrastructure Provider
              </span>
            </div>
            <p className="text-[10px] text-slate-400 max-w-md ml-auto leading-relaxed">
              PegTag validates payment provider signals (Paystack Webhooks) and
              enforces cryptographic signatures. We do not hold funds, settle
              bank transfers, or act as an escrow agent. By using this platform,
              you agree to our Terms of Service.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------
// HELPER COMPONENT: Client-Side Wrapper for Pricing Table
// ---------------------------------------------------------
("use client");
import { useRouter } from "next/navigation";

function PricingClientWrapper() {
  const router = useRouter();
  const handleTierSelect = (tier: string) => {
    // Direct traffic to login/signup to claim the tier
    router.push(`/auth?intent=tier_select&tier=${tier}`);
  };
  return <PricingTable onSelectTier={handleTierSelect} />;
}
