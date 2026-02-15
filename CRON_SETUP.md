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

3. **API limits** (avoid hitting limits):
   - **Binance P2P**: No strict public limits for reasonable use.
   - **exchangerate-api.com** (optional): Free tier ~1500 req/month. If on free tier, run cron every 30 min or skip `EXCHANGERATE_API_KEY` to use Binance-only.
   - **Binance Spot** (fallback): Public USDTNGN ticker, no API key. Used when both P2P and exchangerate-api fail.
   - **Background trigger**: Throttled to max 1 call per currency per 90 seconds from user traffic.

4. **Env vars**:
   - `CRON_SECRET` — required for cron auth
   - `NEXT_PUBLIC_APP_URL` — production URL (e.g. `https://pegtag.com.ng`)
   - `EXCHANGERATE_API_KEY` — optional; improves accuracy when Binance fails
   - `FX_SINGLE_SOURCE_MARKUP_PCT` — optional; markup when only one source works (exchangerate-api or Binance Spot, default 10)
   - `FALLBACK_RATE_USD`, `FALLBACK_RATE_GBP`, etc. — optional; override static fallbacks

---

## 2. Daily Cron (once per day)

**URL**: `https://YOUR_DOMAIN/api/cron/daily`

**Auth** (same as FX cron): Bearer token, x-cron-secret header, or `?secret=YOUR_CRON_SECRET`

**Schedule**: Once daily (e.g. 6:00 AM WAT)

**What it does**: Rehabilitation, daily snapshots, coach digest emails, dispute warnings, expire stale locks.

**Troubleshooting HTTP errors**:
- **401 Unauthorized**: Ensure `CRON_SECRET` is set in Vercel and matches the secret sent by cron-job.org.
- **500 Internal Server Error**: Check Vercel function logs. Common causes:
  - `daily_snapshots` table missing — run migration `20250213000001_daily_snapshots.sql`
  - `RESEND_API_KEY` unset — required for coach/warning emails
  - Supabase connection or permission issues
