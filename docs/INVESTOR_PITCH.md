# PegTag — Investor Pitch (Draft)

## One-liner

PegTag is **the volatility-proof price tag for Nigerian commerce**—a pricing and verification layer that protects merchants’ profit margins from exchange-rate swings while plugging into the payment rails they already use.

---

## Problem

**Exchange rate volatility is the root cause.** For merchants who **buy abroad and sell in Naira**, every move in the rate creates three concrete problems:

- **Pricing chaos** — Merchants guess rates in WhatsApp or spreadsheets, then chase buyers as the rate moves. Quotes go stale within hours.
- **Margin risk** — If the Naira weakens between quote and payment, the merchant eats the loss. If it strengthens, buyers demand a lower price. Either way, trust and margin erode.
- **Operational drag** — Multiple versions of the “same” quote live in chats, screenshots, and bank proofs. Disputes are personal and hard to resolve.

Payment processors (Paystack, Flutterwave, banks) handle **collection**; no one owns the **price the buyer sees and locks** under volatility.

---

## Solution

PegTag sits **between the merchant’s cost and their existing checkout**. It turns a messy quote into a verifiable, volatility-aware price tag:

- Merchant enters **cost** and **profit margin**; PegTag applies the live rate and shows a **safe Naira price** and **replacement cost**.
- Merchant gets a **tag + verify link** to share (DM, WhatsApp, Instagram, email).
- Buyer sees a clear Naira amount and **locks** it; that price is fixed for their payment window.
- PegTag can **auto-refresh unlocked tags** when the rate moves against the merchant and **never lowers the price** when the Naira appreciates—so margin and restocking stay protected.
- **Trust trail** (who saw what, when, what was paid); works with Paystack and bank transfer; B2B add-ons (invoices, VAT, quantity tiers).

One source of truth for price, intent, and proof—with volatility handled by infrastructure, not emotion.

---

## Why now

- **FX volatility is structural.** Import-led Nigerian businesses treat rate swings as a permanent operating reality.
- **Commerce has moved to chat and social.** The more sales happen in DMs and Instagram, the more the “price tag” must be digital, portable, and trustworthy.
- **Payments are commoditizing.** PSPs compete on fees and uptime; the gap is an application-layer product that protects the *price* above them.

PegTag is building the **price layer** for that world.

---

## Business model

SaaS subscription on top of existing rails:

- **Tiers:** Free, Starter, Growth, Business—more locks, volatility reporting, B2B (invoices, VAT, quantity tiers), analytics.
- **Levers:** Overage on active locks; B2B invoicing and reconciliation; cohort and volatility analytics.

PegTag does not move funds, so it avoids PSP-level capital and regulatory load while sitting at a high-value decision point (what price, for whom, under what risk).

---

## Moat and roadmap

- **Data and trust graph** — Over time: costs, FX moves, buyer behaviour, disputes, payment outcomes → better pricing guidance, risk scoring, optional credit-adjacent products.
- **Fit for FX-exposed merchants** — Product and messaging are built for “source abroad, sell in Naira”—a niche large enough to matter and specific enough to own.
- **Extensible surface** — Same primitives (tag, lock, verify, proof, volatility rules) can power B2B invoices, wholesale, storefronts, and future embedded use cases (ERPs, e‑commerce API, logistics). See `PEGTAG_PRO_IMPROVEMENTS.md` → Moat and extensible surface.

Long-term: **the standard for trusted, volatility-proof pricing** in West African commerce—the layer merchants use before they send a link or invoice, regardless of where the buyer pays.
