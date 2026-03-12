import { PegTagLogo } from "@/components/PegTagLogo";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

const FOOTER_COPY = {
  default:
    "The intelligence-driven price infrastructure for Nigerian merchants. Create locks at live FX rates and protect your profit margins.",
  fx: "You source abroad. We protect your price from exchange rate volatility when you tag. Buyer pays. Your profit margin stays yours. Built for Nigerian merchants who sell in Naira.",
} as const;

export function Footer({ variant = "default" }: { variant?: "default" | "fx" }) {
  const tagline = FOOTER_COPY[variant];
  return (
    <footer className="bg-black text-white py-16 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-12 gap-x-8 mb-12">
          <div className="space-y-4">
            <PegTagLogo theme="dark" size="md" />
            <p className="text-sm text-white/60 max-w-sm leading-relaxed">
              {tagline}
            </p>
            <p className="text-[10px] text-white/40 font-medium uppercase tracking-widest mt-6">
              PegTag verifies payment provider events; it does not verify bank
              settlement or hold funds.
            </p>
          </div>

          {/* Product Links */}
          <div className="space-y-4 text-center md:text-right md:place-self-end">
            <h4 className="text-xs font-black uppercase tracking-widest text-white">
              Product
            </h4>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 md:justify-end md:gap-x-6 md:gap-y-2">
              <Link
                href="/features"
                className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block py-3 -my-1 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
              >
                Features
              </Link>
              <Link
                href="/pricing"
                className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block py-3 -my-1 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
              >
                Pricing
              </Link>
              <Link
                href="/how-it-works"
                className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block py-3 -my-1 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
              >
                How It Works
              </Link>
              <Link
                href="/help"
                className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block py-3 -my-1 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
              >
                Help
              </Link>
              <Link
                href="/dashboard"
                className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block py-3 -my-1 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
              >
                Dashboard
              </Link>
            </div>
          </div>

          {/* Company Links - commented out */}
          {/* <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-white">
              Company
            </h4>
            <div className="flex flex-col space-y-2.5">
              <Link href="/about" className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block">About Us</Link>
              <a href="#" className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block">Blog</a>
              <a href="mailto:support@pegtag.io" className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block">Support</a>
              <a href="mailto:sales@pegtag.io" className="text-sm text-white/70 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block">Contact Sales</a>
            </div>
          </div> */}
        </div>

        <Separator className="bg-white/10" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} PegTag. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8">
            <Link
              href="/help"
              className="text-xs text-white/40 hover:text-white transition-colors duration-200 py-2 -my-2 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
            >
              Help
            </Link>
            <a
              href="mailto:support@pegtag.io?subject=PegTag%20Bug%20Report"
              className="text-xs text-white/40 hover:text-white transition-colors duration-200 py-2 -my-2 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
            >
              Report a bug
            </a>
            <Link
              href="/privacy"
              className="text-xs text-white/40 hover:text-white transition-colors duration-200 py-2 -my-2 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-xs text-white/40 hover:text-white transition-colors duration-200 py-2 -my-2 min-h-[44px] flex items-center justify-center md:py-0 md:my-0 md:min-h-0"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
