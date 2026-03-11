# SEO for PegTag

Recommendations and what’s already in place.

---

## Done in codebase

- **metadataBase** – Root layout uses `NEXT_PUBLIC_APP_URL` so all relative URLs (OG, sitemap) resolve correctly.
- **Title template** – `%s | PegTag` so every page gets a consistent suffix.
- **Default description & keywords** – Root metadata includes a clear description and relevant keywords (price tags, market verified, exchange rate, Naira, merchant tools, Nigeria).
- **Open Graph & Twitter defaults** – `openGraph.type`, `locale`, `siteName`; `twitter.card` for link previews.
- **Sitemap** – `app/sitemap.ts` generates `/sitemap.xml` with landing, how-it-works, features, pricing, about, support, help, protection, terms, privacy, auth. Priorities and change frequencies set.
- **Robots** – `app/robots.ts` allows `/`, disallows `/dashboard/`, `/api/`, `/auth/`, `/create`, `/dev/`, `/logo/`, and points to the sitemap.
- **Verify page** – Dynamic `generateMetadata` and `opengraph-image.tsx` for shared links (product name, price, OG image).
- **JSON-LD** – Homepage has `WebApplication` structured data (name, description, url, category, offers).
- **Page-level metadata** – Layouts for how-it-works, features, pricing, about with unique titles and descriptions.

---

## Recommended next steps

### 1. Content & keywords

- **Landing copy** – Keep the hero and subhead focused on “market-verified price tags,” “protected FX rate,” “one link,” “analytics,” “Nigeria/Naira” where it fits naturally.
- **Blog or use-case pages** – Add a few pages like “Price tags for Instagram vendors,” “Pricing in volatile markets,” “How to protect your Naira price for the payment window.” Target long-tail queries (e.g. “how to price products in Naira,” “share price tag link Nigeria”).
- **FAQ** – Add an FAQ section or page (e.g. “What is a PegTag?”, “How does the calculator work?”, “Is my payment secure?”). Consider FAQ schema if you add a dedicated FAQ page.

### 2. Technical

- **Canonical URLs** – Next.js and `metadataBase` handle canonicals in most cases. If you add non-canonical URLs (e.g. query params for A/B tests), set `metadata.alternates.canonical` on those pages.
- **NEXT_PUBLIC_APP_URL** – Always set in production (e.g. `https://pegtag.io`) so sitemap, robots, and OG URLs are correct.
- **Structured data** – Optional: add `Organization` JSON-LD (logo, sameAs for social), or `FAQPage` if you add a proper FAQ page.
- **Core Web Vitals** – Keep images optimized (you use Next Image and OG image generation). Lazy-load below-the-fold content where it makes sense.

### 3. Indexation & tools

- **Google Search Console** – Add the property for `pegtag.io`, submit sitemap `https://pegtag.io/sitemap.xml`, and monitor coverage and queries.
- **Bing Webmaster Tools** – Add site and submit the same sitemap.
- **Rich results** – Use [Google’s Rich Results Test](https://search.google.com/test/rich-results) for the homepage (WebApplication) and any page where you add FAQ or other schema.

### 4. Sharing & social

- **Verify link shares** – Shared verify links use dynamic OG image and title/description; test with [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) and [Twitter Card Validator](https://cards-dev.twitter.com/validator) (or equivalent).
- **Default OG image** – Consider a default `opengraph-image` for the root (e.g. `app/opengraph-image.tsx`) so any page without its own OG image still gets a branded preview.

### 5. Local / Nigeria

- **Locale** – Root `openGraph.locale` is `en_NG`; keep it if you target Nigeria first.
- **Keywords** – Already include Naira, Nigeria, merchant; you can add city or region terms if you target specific areas later.

---

## Quick checklist

| Item | Status |
|------|--------|
| Sitemap | ✅ `app/sitemap.ts` |
| Robots | ✅ `app/robots.ts` |
| metadataBase + title template | ✅ Root layout |
| Default description & keywords | ✅ Root layout |
| OG/Twitter defaults | ✅ Root layout |
| Verify page OG image + metadata | ✅ |
| Homepage JSON-LD | ✅ WebApplication |
| How-it-works / Features / Pricing / About metadata | ✅ Layouts |
| Search Console + sitemap submit | Manual |
| Blog or use-case content | Optional |
| FAQ page + schema | Optional |
| Default root OG image | Optional |

Use this as the single reference for “what we did” and “what to do next” for PegTag SEO.
