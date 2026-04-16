# PegTag Pro Improvements — Implementation Phases

**North star persona (core memory):**  
Serious FX‑exposed merchants who hate losing margin and want to look like pros (e.g. phone/laptop/fashion/appliance/travel/B2B importers quoting in USD/GBP/EUR/CNY, settling in NGN).

**Execution rule:** Implement all items in each phase completely before moving to the next. No half-done phases. Maintain precision and professionalism.

---

## Phase 1: Store + Trust Surface

- [x] **Merchant blurb** — Add field in settings (e.g. "Short store description"); show on store page under store name.
- [x] **Trust badge on store** — Store header: badge showing "Trusted seller" / Trust Score when available, or "Protected by PegTag · FX Protected" when applicable.
- [x] **FX-protected pill on product cards** — On `/s/[slug]` item cards, show small "FX Protected" or "Auto-verified" pill when lock is Paystack/protected.
- [x] **Trust policy copy** — Disputes page + Settings: clear strip — "If buyer uploads fake proof or never uploads proof, you are not penalized. Disputes only count when you reject a fair claim."
- [x] **Verify page buyer hint** — Subtle line for buyers: "Uploading fake receipts or claiming you paid when you haven't will hurt your standing; merchants are protected."
- [x] **Protected by PegTag label** — Optional label on store and/or tag cards: "Protected by PegTag's Trust Engine" with learn-more.

---

## Phase 2: Product Images

- [ ] **Schema** — Migration: add `product_image_url` to `tags` (nullable).
- [ ] **Create flow** — Optional product image upload in calculator/create flow (or "Add image later"); store in tags.
- [ ] **Store page** — On `/s/[slug]`, show product image when present; fallback to current card when no image.

---

## Phase 3: Opinionated Workflow

- [x] **Dashboard "Your setup" box** — Show at a glance: Paystack connected / not; Store live at `/s/slug` / not set; Branding set / default. Clear CTAs for what’s missing.
- [x] **Calculator emphasis** — Visually emphasize Protected + Paystack as "Recommended for serious merchants"; de-emphasize manual-only for high-ticket.
- [x] **Pro setup checklist (optional)** — Post-signup or inline prompts: Connect Paystack → Set business name/logo/color → Set store link → Create first tag (integrated into Your setup box).

---

## Phase 4: Calculator Staging

- [x] **Two layers** — Core inputs always visible: currency, FX mode, cost, margin, shipping, final price, validity. Advanced (VAT, branding, negotiable, product image) in a collapsible "Advanced" section with hint.
- [x] **Contextual help** — Under FX Protected: "At this rate, you're covered if [peg currency]/NGN moves up to ~1.5% before buyer pays." Unprotected shows manual rate input, not live rate.

---

## Phase 5: Instrumentation

- [x] **Cohort definition (dev)** — "FX-exposed serious": creates tags with non-NGN peg currency AND (Paystack connected OR store slug set). Implemented in `src/lib/phase5-cohort.ts`.
- [x] **Cohort metrics (dev)** — For that cohort, track: active FX-protected tags count, Paystack vs manual ratio, dispute rate, store page visits (`/s/[slug]`), verify conversion. Dev UI at `/dev/pro-phase5`. Store views tracked via `StorePageViewTracker` + `store_page_views` table. Use for prioritization (e.g. if store visits high but conversion low → improve verify flow).
- [x] **Cohort analytics in main codebase** — `/dashboard/analytics` shows cohort metrics when `ENABLE_COHORT_ANALYTICS=true`. Sidebar shows "Analytics" when env set; page 404s otherwise.

---

## Phase 6: B2B, Mobile, Onboarding

- [x] **B2B** — Quantity tiers and bulk pricing in main codebase (Calculator, verify, tiers).
- [x] **FX onboarding** — Guided flow at `/onboarding`; dashboard "Your setup" links to it.
- [x] **Mobile polish** — Verify: sticky "Lock price for X min" CTA bar on mobile (md:hidden), safe-area padding. Store already had safe-area.
---

## Future: Embedded integrations (ERPs, logistics, e‑commerce, platforms)

- [ ] **Partner API & components** — Expose PegTag as a price and verification API (create tags, create/read locks, verify status) with secure API keys and webhooks so ERP, invoicing, logistics, or e‑commerce platforms can embed PegTag flows directly in their UIs.
- [ ] **Embedded pricing in ERPs** — Allow ERPs to call PegTag when a sales order or invoice is being created, so the volatility‑proof price and verify link appear inside the ERP document and emails.
- [ ] **E‑commerce store API** — E‑commerce platforms call PegTag with product/cost/margin; PegTag returns safe Naira price and verify/lock URL. Storefront shows PegTag price and “Lock & pay” (redirect or embedded widget). PegTag remains the price layer; the platform stays the storefront.
- [ ] **Logistics & fulfilment checks** — Allow logistics / 3PL platforms to check PegTag before dispatch: confirm that an order has a valid lock and payment status, and surface a small “Verified by PegTag” status in driver or operations dashboards.

---

## Moat and extensible surface (for pitch / strategy)

**Moat**
- **Data and trust graph** — Over time PegTag accumulates cost, FX moves, buyer behaviour, disputes, and payment outcomes; enables better pricing guidance, risk scoring, and optional credit‑adjacent products.
- **Fit for FX‑exposed merchants** — Product and messaging are built for “source abroad, sell in Naira”; defensible niche without trying to be a generic checkout.

**Extensible surface (same primitives: tag, lock, verify, proof, volatility rules)**
- **Today:** Web app (create tag, verify page, store/link‑in‑bio, dashboard), Paystack + manual transfer, B2B (invoices, quantity tiers, VAT).
- **Future:** Partner API so the same primitives power:
  - **ERPs / invoicing** — PegTag price and verify link inside orders and invoices.
  - **E‑commerce stores** — API for product pages and checkout; store shows PegTag price and lock/verify flow (redirect or embed).
  - **Logistics / 3PL** — Check lock and payment status before dispatch; “Verified by PegTag” in operations UI.

Long‑term: standard for trusted, volatility‑proof pricing in West African commerce—the layer merchants use before sending a link or invoice, regardless of where the buyer pays.

---

*Last updated: implementation plan confirmed. Execute in order; complete each phase before starting the next. Future section is exploratory and not yet implemented.*
