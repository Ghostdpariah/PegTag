# PegTag Payment Architecture

This document describes how payments flow through PegTag. It is the source of truth for compliance and legal review.

---

## Design principle: PegTag does not process lock payments

PegTag is a **price-lock and verification platform**, not a payment processor for merchant transactions. Funds for lock/tag payments never flow through PegTag. Only subscription fees are collected by the platform.

---

## Two distinct payment flows

### 1. Lock / tag payments (merchant Paystack)

| Step | Actor | Action |
|------|-------|--------|
| 1 | Merchant | Creates price lock, configures Paystack keys in Brand Settings |
| 2 | Merchant | Sets webhook URL in Paystack Dashboard → `https://{domain}/api/webhooks/paystack` |
| 3 | Buyer | Opens verify page, clicks "Pay with Paystack" |
| 4 | PegTag | Uses **merchant's** public key to open Paystack Pop |
| 5 | Buyer | Pays via Paystack (card, bank, etc.) |
| 6 | Paystack | Settles funds to **merchant's** connected bank account |
| 7 | Paystack | Sends webhook to PegTag |
| 8 | PegTag | Verifies HMAC with **merchant's** secret, updates lock status |

**Fund flow:** Buyer → Paystack → Merchant's bank. PegTag never holds or transmits these funds.

**Key locations:**
- Verify page: `src/app/verify/[id]/client.tsx` — uses `merchant.paystack_public_key` only
- Webhook: `src/app/api/webhooks/paystack/route.ts` — uses merchant secret for lock references
- Verify action: `src/app/actions/verify.ts` → `verifyLockPaymentAction` — uses merchant secret

---

### 2. Subscription payments (platform Paystack)

| Step | Actor | Action |
|------|-------|--------|
| 1 | Merchant | Clicks upgrade in dashboard |
| 2 | PegTag | Uses **platform** public key (`NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`) |
| 3 | Merchant | Pays subscription fee via Paystack |
| 4 | Paystack | Settles to platform account |
| 5 | PegTag | Verifies via `verifySubscriptionUpgradeAction`, updates tier |

**Fund flow:** Merchant → Paystack → Platform (PegTag). Platform revenue only.

**Key locations:**
- Upgrade modal: `src/components/UpgradeModal.tsx` — uses `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
- Upgrade action: `src/app/actions/upgrade.ts` — uses `PAYSTACK_SECRET_KEY`

---

## Reference format rules

| Reference format | Example | Flow |
|------------------|---------|------|
| `LOCK-XXXXXXXX` | `LOCK-A1B2C3` | Lock payment → merchant secret |
| `SUB-{timestamp}` | `SUB-1739456789123` | Subscription → platform secret |
| Other | — | Webhook verifies with platform secret, not processed as lock |

---

## Webhook verification logic

1. Parse `reference` from event.
2. If `reference` matches lock pattern (`LOCK-*`): fetch lock → merchant → merchant's decrypted secret → verify HMAC.
3. Else: use platform `PAYSTACK_SECRET_KEY` → verify HMAC.
4. If lock reference: process lock (update status, merchant stats). If not lock: return 200 (subscription handled by frontend callback).

---

## Security

- Merchant secret keys: encrypted at rest (`paystack_secret_key_encrypted`), decrypted only server-side for webhook/verify.
- Platform secret: `PAYSTACK_SECRET_KEY` in env, never exposed to client.
- Public keys: safe to expose; merchant public key passed to verify page for Paystack Pop.

### Encryption key rotation

If `PEGTAG_SECRET` or `ENCRYPTION_KEY` must be rotated:

1. Set `OLD_ENCRYPTION_KEY` or `OLD_PEGTAG_SECRET` to the current key.
2. Set `ENCRYPTION_KEY` or `PEGTAG_SECRET` to the new key.
3. Run: `npm run db:rotate-encryption` (uses `scripts/rotate-encryption-key.mjs`).
4. Update `.env` with the new key; remove `OLD_*` vars.
5. Restart the app.

Run during low-traffic. Ensure `DATABASE_URL` is in `.env.local`.

---

## Merchant setup requirements

For FX Protected (Paystack) tags to work:

1. Merchant must add Paystack public and secret keys in Brand Settings.
2. Merchant must set Paystack webhook URL to `https://{domain}/api/webhooks/paystack`.
3. Without both, lock Paystack button does not appear; buyer sees "Merchant has not connected Paystack."

---

## Environment variables

| Variable | Use | Where |
|----------|-----|-------|
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Subscription Paystack Pop | UpgradeModal |
| `PAYSTACK_SECRET_KEY` | Subscription verify, webhook fallback | upgrade.ts, webhook |
| `PEGTAG_SECRET` or `ENCRYPTION_KEY` | Encrypt merchant secrets | encryption.ts |

Merchant keys are stored in `merchants.paystack_public_key` and `merchants.paystack_secret_key_encrypted`.
