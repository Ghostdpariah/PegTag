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
