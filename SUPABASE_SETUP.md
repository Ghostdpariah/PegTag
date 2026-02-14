# Supabase Setup Guide

This guide walks you through dropping old tables and wiring up Supabase so everything works with the PegTag codebase.

---

## Prerequisites

- Supabase project created at [supabase.com](https://supabase.com)
- `.env.local` with:
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
  SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
  ```

---

## Option A: Full Reset via Supabase Dashboard (Recommended)

### Step 1: One-Shot Reset + Schema

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard) → **SQL Editor**
2. Copy the entire contents of **`supabase/scripts/full_reset_and_schema.sql`**
3. Paste and run it

This drops all PegTag tables, recreates the full schema, adds `trust_score_snapshot`, and wires the signup trigger. **All data will be lost.**

### Step 2: Create Storage Buckets

In **Storage**:

1. Create bucket `logos` (public or private per your needs)
2. Create bucket `proofs` (private recommended)
3. Add RLS policies if using private buckets (service role can write)

### Step 3: Verify

- Sign up / sign in – a merchant row should be created via the `on_auth_user_created` trigger
- Create a lock – should succeed
- Check dashboard – metrics and tags should load

---

## Option B: Supabase CLI (Local + Remote)

### Step 1: Install Supabase CLI

```bash
npm install -g supabase
```

### Step 2: Link Your Project

```bash
cd /Users/admin/Documents/pegtag
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

(`YOUR_PROJECT_REF` is in the project URL: `https://supabase.com/dashboard/project/YOUR_PROJECT_REF`)

### Step 3: Reset Local DB (if using local Supabase)

```bash
supabase db reset
```

### Step 4: Push Migrations to Remote

```bash
supabase db push
```

**Note:** `db push` applies only **new** migrations. If your remote DB already has old schema, you must reset it first via Option A (run the reset script in SQL Editor), then either:

- Mark migrations as re-applied, or  
- Run the full schema SQL manually as in Option A

---

## Tables Created (Reference)

| Table | Purpose |
|-------|---------|
| `merchants` | User profile, tier, trust score, bank details, branding |
| `tags` | Product templates (name, cost, margin) |
| `price_locks` | Active locks with final price, status, payment method |
| `lock_events` | Audit trail (LOCK, PAYMENT_START, PAID, DISPUTED) |
| `proof_hashes` | Anti-duplicate proof uploads |
| `integrity_history` | Status change log (GOOD → WARNING → RESTRICTED) |
| `daily_snapshots` | Analytics aggregates |
| `exchange_rates` | FX rate cache |

---

## Triggers & RPCs

- **`on_auth_user_created`** – Creates a merchant row when a user signs up
- **`atomic_create_lock`** – Creates a lock and deducts credit in one transaction
- **`increment`** – Generic counter (paystack_success_count, lock_credits, etc.)

---

## Post-Setup Checklist

- [ ] Auth: Email sign-in works
- [ ] Merchant row created on signup
- [ ] Create lock flow works
- [ ] Verify page loads for a lock ID
- [ ] Dashboard shows tags and metrics
- [ ] Storage: Logo upload works (Starter+)
- [ ] Paystack webhook URL configured (if using Paystack)
