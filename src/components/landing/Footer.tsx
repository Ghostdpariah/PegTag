import { PegTagLogo } from "@/components/PegTagLogo";
import { Separator } from "@/components/ui/separator";
import Link from "next/link"; // ✅ Imported Link for routing

export function Footer() {
  return (
    <footer className="bg-black text-white py-16">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-12 gap-x-8 mb-12">
          {/* Logo & Disclaimer */}
          <div className="col-span-2 space-y-4">
            <PegTagLogo theme="dark" size="md" />
            <p className="text-sm text-white/60 max-w-sm leading-relaxed">
              The intelligence-driven price infrastructure for Nigerian
              merchants. Lock prices to live FX rates and protect your margins.
            </p>
            <p className="text-[10px] text-white/40 font-medium uppercase tracking-widest mt-6">
              PegTag verifies payment provider events; it does not verify bank
              settlement or hold funds.
            </p>
          </div>

          {/* Product Links - ✅ UPDATED TO REAL ROUTES */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-white">
              Product
            </h4>
            <div className="flex flex-col space-y-2.5">
              <Link
                href="/features"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                Features
              </Link>
              <Link
                href="/pricing"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                Pricing
              </Link>
              <Link
                href="/how-it-works"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                How It Works
              </Link>
              <Link
                href="/dashboard"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                Dashboard
              </Link>
            </div>
          </div>

          {/* Company Links - ✅ UPDATED */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-white">
              Company
            </h4>
            <div className="flex flex-col space-y-2.5">
              <Link
                href="/about"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                About Us
              </Link>
              <a
                href="#"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                Blog
              </a>
              <a
                href="mailto:support@pegtag.com.ng"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                Support
              </a>
              <a
                href="mailto:sales@pegtag.com.ng"
                className="text-sm text-white/70 hover:text-white transition-colors"
              >
                Contact Sales
              </a>
            </div>
          </div>
        </div>

        <Separator className="bg-white/10" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} PegTag. All rights reserved.
          </p>
          <div className="flex items-center gap-8">
            {/* ✅ FIXED: Corrected real routes for legal documents */}
            <Link
              href="/privacy"
              className="text-xs text-white/40 hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-xs text-white/40 hover:text-white transition-colors"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
