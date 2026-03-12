# PegTag Cron Jobs

## 1. FX Rate Update (every 2 min)

1. **URL**:
   ```
   https://YOUR_DOMAIN/api/cron/update-rates
   ```

2. **Auth** (one of):
   - Header: `Authorization: Bearer YOUR_CRON_SECRET`
   - Header: `x-cron-secret: YOUR_CRON_SECRET`
   - Query: `?secret=YOUR_CRON_SECRET`

3. **Schedule**: **Every 2 minutes** — matches cache freshness. Keep as is.

3. **API limits**: Binance P2P + Binance Spot only (no exchangerate-api to avoid quota issues).
   - **Binance P2P**: Primary; median of top 10 ads.
   - **Binance Spot**: Fallback when P2P fails; public USDTNGN ticker, no API key.
   - **Background trigger**: Throttled to max 1 call per currency per 90 seconds from user traffic.

4. **Env vars**:
   - `CRON_SECRET` — required for cron auth
   - `NEXT_PUBLIC_APP_URL` — production URL (e.g. `https://pegtag.io`)
   - `FX_SINGLE_SOURCE_MARKUP_PCT` — optional; markup when only Binance Spot works (default 10)
   - `FALLBACK_RATE_USD`, `FALLBACK_RATE_GBP`, etc. — optional; override static fallbacks

---

## 2. Daily Cron (once per day)

**URL**: `https://YOUR_DOMAIN/api/cron/daily`

**Auth** (same as FX cron): Bearer token, x-cron-secret header, or `?secret=YOUR_CRON_SECRET`

**Schedule**: Once daily (e.g. 6:00 AM WAT)

**What it does**: Rehabilitation, daily snapshots, coach digest emails, dispute warnings, expire stale locks.

**Troubleshooting HTTP errors**:
- **401 Unauthorized**:
  1. **Vercel**: In Project → Settings → Environment Variables, add `CRON_SECRET` (same value for Production/Preview if you use both). Redeploy after adding.
  2. **cron-job.org**: Pass the secret in the URL (easiest):  
     `https://www.pegtag.io/api/cron/daily?secret=YOUR_CRON_SECRET`  
     Or add a custom header: `x-cron-secret` = `YOUR_CRON_SECRET`, or `Authorization` = `Bearer YOUR_CRON_SECRET`.
- If the response body says **"CRON_SECRET not configured"**, the env var is missing in Vercel.
- **500 Internal Server Error**: Check Vercel function logs. Common causes:
  - `daily_snapshots` table missing — run migration `20250213000001_daily_snapshots.sql`
  - `RESEND_API_KEY` unset — required for coach/warning emails
  - Supabase connection or permission issues

---

## 3. Auto-refresh (optional; after update-rates)

**URL**: `https://YOUR_DOMAIN/api/cron/auto-refresh`

**Auth**: Same as above (Bearer, x-cron-secret, or `?secret=YOUR_CRON_SECRET`).

**Schedule**: Run **after** update-rates (e.g. every 15–60 min). Uses `exchange_rates` table only (no extra paid API).

**What it does**: For merchants who have enabled auto-refresh rules (Dashboard → **Volatility** or `/dashboard/auto-refresh`), refreshes **unlocked** ACTIVE tags to the current rate when:
- **Threshold**: Rate has moved ≥ merchant’s threshold % since tag creation. This is checked on **every** cron run, so if the rate moves after the merchant’s “daily refresh time,” the next run (e.g. 15–60 min later) still applies the threshold and refreshes—no gap until the next day.
- **Schedule**: Current time in Nigeria (WAT) is in the configured hour (e.g. 09:00 = 9:00 AM Nigerian time). So “daily time” means “also refresh at this time”; the threshold rule runs on every invocation.

**Requires**: Migration `20250231000001_merchant_auto_refresh_rules.sql` (adds `auto_refresh_enabled`, `auto_refresh_threshold_pct`, `auto_refresh_schedule_utc` on `merchants`).
