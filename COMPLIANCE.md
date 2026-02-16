# PegTag Compliance & Legal Notes

This document supports legal review and compliance. It is not legal advice.

---

## PegTag's role

PegTag provides:
- Price-lock creation (FX-protected or unprotected)
- Verification of payment status (via Paystack webhooks or manual proof upload)
- Trust scoring and dispute handling

PegTag does **not**:
- Collect funds for lock/tag payments
- Disburse funds to merchants
- Act as a payment intermediary for merchant transactions
- Hold customer funds in escrow

---

## Payment flows (summary)

| Flow | Funds go to | PegTag role |
|------|-------------|-------------|
| Lock payment | Merchant's Paystack → Merchant's bank | Orchestrator only; updates lock status on webhook |
| Subscription | Platform Paystack → PegTag | Platform collects revenue |

---

## Regulatory considerations (Nigeria)

| Area | Status | Notes |
|------|--------|-------|
| Money transmission | Lock payments: PegTag does not transmit | Funds flow directly to merchant via Paystack |
| Payment facilitation | Lower risk | PegTag facilitates; Paystack processes |
| PSP licensing | N/A for lock flows | Paystack is the licensed PSP |
| Data protection (NDPR) | Applies | Merchant keys encrypted; PII handled per policy |
| Tax (FIRS, VAT) | Applies | Platform subscription revenue; VAT per Finance Act 2019 |
| Terms of service | Required | Define role, disclaimers, liability limits |

---

## Data handling

- **Merchant Paystack keys:** Stored encrypted; decrypted only server-side for webhook verification and payment confirmation.
- **Lock/transaction data:** Stored in Supabase; used for audit trail, trust scoring, dispute resolution.
- **No resale:** PegTag does not sell merchant or buyer data.

---

## Recommendations for legal review

1. **Terms of service / Merchant agreement**
   - Define PegTag as orchestrator, not payment processor, for lock flows
   - Clarify that merchants are responsible for their Paystack configuration and webhook setup
   - Limit liability for payment disputes, fraud, or settlement delays
   - Reference this architecture

2. **Privacy policy**
   - Describe collection and use of payment-related data
   - State encryption and retention practices
   - Mention Paystack as sub-processor for payment data

3. **Paystack merchant obligations**
   - Merchants must configure webhook URL
   - Merchants must comply with Paystack's terms
   - Merchants responsible for chargebacks and disputes on their account

4. **Audit trail**
   - `lock_events` and `security_events` provide immutable logs for forensics and disputes

---

## Architecture reference

See [PAYMENT_ARCHITECTURE.md](./PAYMENT_ARCHITECTURE.md) for technical flow details.
