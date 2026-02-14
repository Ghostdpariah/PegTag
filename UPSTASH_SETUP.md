# Upstash Rate Limiting Setup

PegTag uses [Upstash Redis](https://upstash.com) with `@upstash/ratelimit` for application-level rate limiting.

---

## Step 1: Create an Upstash Redis Database

1. Go to [console.upstash.com](https://console.upstash.com)
2. Sign up or log in
3. Click **Create Database**
4. Choose:
   - **Type**: Regional (cheapest) or Global
   - **Region**: Pick one close to your app (e.g. `us-east-1` if on Vercel US)
5. Create the database

---

## Step 2: Get REST API Credentials

In your Upstash database dashboard:

1. Open the **REST API** section
2. Copy **UPSTASH_REDIS_REST_URL**
3. Copy **UPSTASH_REDIS_REST_TOKEN**

---

## Step 3: Add Environment Variables

Add to `.env.local` (local dev) and **Vercel** (Project → Settings → Environment Variables):

```
UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token-here
```

Add both to **Production**, **Preview**, and **Development** if needed.

---

## Step 4: Redeploy

After adding env vars in Vercel, trigger a redeploy (or push a commit).

---

## What’s Rate Limited?

| Endpoint / Action | Limit | Identifier |
|-------------------|-------|------------|
| Proof upload | 5 per minute | IP |
| Oracle API (`GET /api/oracle`) | 60 per minute | IP |
| Create tag | 10 per minute | User ID |

If Upstash env vars are **not** set, rate limiting is skipped (no errors; useful for local dev).

---

## Free Tier

Upstash free tier typically includes:

- 10,000 commands/day
- Sufficient for most small/medium apps
