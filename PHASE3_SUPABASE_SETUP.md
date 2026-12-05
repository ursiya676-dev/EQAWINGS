# Phase 3 — Supabase Configuration & Database Setup Guide

Follow these exact steps to provision your production PostgreSQL database, Row Level Security (RLS), and Storage bucket for **Eqawings**.

## Step 1: Create Your Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Choose **Project Name:** `eqawings-platform`, choose a strong database password, and select **Region:** `South Asia (Mumbai — ap-south-1)` for lowest latency in India.

## Step 2: Run the 4 SQL Migrations in Order
Open **SQL Editor -> New query** in your Supabase Dashboard and execute each file in `supabase/migrations/` in exact order:
1. `supabase/migrations/001_initial_schema.sql` — Creates all 12 normalized tables (`profiles`, `user_roles`, `customers`, `leads`, `projects`, `tasks`, `employees`, `transactions`, `invoices`, `services`, `website_content`, `activity_logs`), foreign keys, check constraints, indexes, and `updated_at` triggers.
2. `supabase/migrations/002_rls_policies.sql` — Enables Row Level Security on all 12 tables, creates `SECURITY DEFINER` role helper functions, and locks down all staff/finance/audit tables while allowing public website forms to `INSERT` into `leads`.
3. `supabase/migrations/003_seed_public_cms.sql` — Seeds ONLY your 4 real Eqawings services and default homepage/contact CMS blocks (zero fake customers or financial data).
4. `supabase/migrations/004_storage_bucket.sql` — Creates the `eqawings-media` Storage bucket (5 MB limit, image MIME types only, admin-only upload).

## Step 3: Lock Down Supabase Auth (No Public Admin Registration)
1. Go to **Authentication -> Providers -> Email**.
2. Disable **Allow new users to sign up** (or keep signups invite-only) so nobody on the internet can create an account.
3. Go to **Authentication -> Users -> Add user -> Create new user** to create your own Super Admin login (email + strong password, check **Auto Confirm User**).
4. Copy your new user's **UUID** and run this one-time SQL in **SQL Editor**:
```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('PASTE-YOUR-USER-UUID-HERE', 'super_admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';
```

## Step 4: Add Public Keys to Netlify & Local `.env`
In Supabase Dashboard -> **Project Settings -> API**, copy:
- **Project URL** -> `VITE_SUPABASE_URL`
- **anon / public key** -> `VITE_SUPABASE_ANON_KEY`

Add those two variables in:
- **Netlify Dashboard -> Site Configuration -> Environment Variables** (then trigger a redeploy).
- Locally in `.env` (never commit `.env` to GitHub).

> **SECURITY WARNING:** Never copy the `service_role` key into `.env` or any `VITE_*` variable. It will only be used server-side inside Netlify Functions in Phase 9.
