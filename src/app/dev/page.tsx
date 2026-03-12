// Dev index — links to dev routes. Blocked in production.
import Link from "next/link";

export default function DevIndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Dev Environment</h1>
        <p className="text-sm text-slate-500">
          No auth required. These routes return 404 in production.
        </p>
        <ul className="space-y-2">
          <li>
            <Link
              href="/dev/download-preview"
              className="text-orange-600 hover:underline font-medium"
            >
              Download image preview
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Tag + Download + <strong>Preview (eye)</strong> to see exact image</span>
          </li>
          <li>
            <Link
              href="/dev/calculator"
              className="text-orange-600 hover:underline font-medium"
            >
              Calculator
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Create tag form</span>
          </li>
          <li>
            <Link
              href="/dev/calculator-screenshot"
              className="text-orange-600 hover:underline font-medium"
            >
              Calculator screenshot (2×)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Capture calculator at 2× resolution for landing preview</span>
          </li>
          <li>
            <Link
              href="/dev/landing-calculator-preview"
              className="text-orange-600 hover:underline font-medium"
            >
              Full landing page preview
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Hero → HowItWorks → Calculator → Features → Pricing (production flow)</span>
          </li>
          <li>
            <Link
              href="/dev/landing-fx"
              className="text-orange-600 hover:underline font-medium"
            >
              FX-focused landing (review)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Same layout, FX-exposed merchant copy (dev only)</span>
          </li>
          <li>
            <Link
              href="/dev/how-it-works"
              className="text-orange-600 hover:underline font-medium"
            >
              How it works
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Educational flow: concepts, set price, share, volatility, buyer journey, store, trust, B2B</span>
          </li>
          <li>
            <Link
              href="/dev/branded-card"
              className="text-orange-600 hover:underline font-medium"
            >
              Branded tag card sample
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Card with logo + brand color</span>
          </li>
          <li>
            <Link
              href="/dev/add-tag-preview"
              className="text-orange-600 hover:underline font-medium"
            >
              Add Tag to Product Image
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Test overlay on product photo</span>
          </li>
          <li>
            <Link
              href="/dev/verify/preview"
              className="text-orange-600 hover:underline font-medium"
            >
              Verify (Buyer) Page
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Preview buyer page (mock data, no DB)</span>
          </li>
          <li>
            <Link
              href="/dev/link-in-bio"
              className="text-orange-600 hover:underline font-medium"
            >
              Link-in-bio
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Public /s/[slug] page (Instagram one-link)</span>
          </li>
          <li>
            <Link
              href="/dev/pro-phase1"
              className="text-orange-600 hover:underline font-medium"
            >
              Pro Phase 1 (store + trust)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Store blurb, trust badge, FX pill, policy strip, buyer hint</span>
          </li>
          <li>
            <Link
              href="/dev/pro-phase2"
              className="text-orange-600 hover:underline font-medium"
            >
              Pro Phase 2 (product images)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Store cards with images, create flow with optional image upload</span>
          </li>
          <li>
            <Link
              href="/dev/pro-phase3"
              className="text-orange-600 hover:underline font-medium"
            >
              Pro Phase 3 (opinionated workflow)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Your setup box, calculator emphasis, pro checklist</span>
          </li>
          <li>
            <Link
              href="/dev/pro-phase4"
              className="text-orange-600 hover:underline font-medium"
            >
              Pro Phase 4 (calculator staging)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Two-layer layout (core + advanced), contextual FX coverage</span>
          </li>
          <li>
            <Link
              href="/dev/pro-phase5"
              className="text-orange-600 hover:underline font-medium"
            >
              Pro Phase 5 (instrumentation)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— FX-exposed cohort, metrics (Paystack ratio, dispute rate, store visits, verify conversion)</span>
          </li>
          <li>
            <Link
              href="/dev/pro-phase6"
              className="text-orange-600 hover:underline font-medium"
            >
              Pro Phase 6 (B2B, mobile, onboarding)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Invoices & wholesale, mobile polish checklist, FX importer onboarding flow</span>
          </li>
          <li>
            <Link
              href="/dev/auto-refresh"
              className="text-orange-600 hover:underline font-medium"
            >
              Auto-refresh rules (volatility)
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Set threshold % and/or daily UTC time; cron refreshes unlocked tags (dev)</span>
          </li>
          <li>
            <Link
              href="/dev/delivery"
              className="text-orange-600 hover:underline font-medium"
            >
              Delivery (affiliate) preview
            </Link>
            <span className="text-slate-500 text-sm ml-2">— Buyer + merchant &quot;Book delivery&quot; flow (dev only)</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
