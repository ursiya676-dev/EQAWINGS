# Eqawings Platform — Final Production Launch Guide (Phases 1–10 Complete)

Follow these 4 steps once to take your complete **Eqawings Public Website + Hidden Admin Business Management Platform** live on GitHub, Supabase, and Netlify.

---

## Step 1: Push This Code to Your GitHub Repo (`ursiya676-dev/EQAWINGS`)
1. Unzip `eqawings-complete-platform.zip`.
2. Replace the old single `index.html` in your `ursiya676-dev/EQAWINGS` repository with all files from this folder (including `package.json`, `netlify.toml`, `public/`, `src/`, `supabase/`, and `netlify/`).
3. Commit and push to `main`.

---

## Step 2: Provision Supabase Database & Your Super Admin Login
1. Sign in at [supabase.com](https://supabase.com) and create a new project (`eqawings-platform`, Region: `Mumbai / ap-south-1`).
2. Open **SQL Editor → New query** and run these 4 files in exact order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_seed_public_cms.sql`
   - `supabase/migrations/004_storage_bucket.sql`
3. Go to **Authentication → Providers → Email** and **turn OFF "Allow new users to sign up"** (invite-only).
4. Go to **Authentication → Users → Add user → Create new user**:
   - Enter your chosen **Admin Gmail** and a strong **Password**.
   - Check **Auto Confirm User** and click **Create user**.
5. Copy your new user's **User UID** and run this SQL in **SQL Editor**:
```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('PASTE-YOUR-USER-UID-HERE', 'super_admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';
```

---

## Step 3: Add Environment Variables in Netlify
In **Supabase → Project Settings → API**, copy your keys and add them in **Netlify Dashboard → Site Configuration → Environment Variables**:

| Variable | Value | Where Used |
|---|---|---|
| `VITE_SUPABASE_URL` | Your Supabase Project URL | Frontend + Functions |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase `anon` public key | Frontend (safe with RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase `service_role` secret key | **Netlify Functions ONLY** (never prefixed with `VITE_`) |

Click **Trigger deploy → Clear cache and deploy site** in Netlify.

---

## Step 4: Verify Production Launch
- **Public Website (`https://your-site.netlify.app`):** Test clicking a service card and submitting Name, Gmail, Mobile Number. Confirm zero visible Admin links on the page.
- **Hidden Admin Login (`https://your-site.netlify.app/admin/login` or `Ctrl + Shift + A`):** Sign in with your Admin Gmail & Password.
- **Leads & CRM:** Confirm your test website inquiry appeared automatically in `/admin/leads`.
- **Finance:** Confirm revenue/expenses start cleanly at `₹0` (zero fake figures).
- **Website CMS:** Edit the announcement banner or hero text and verify it updates the public site live.
- **Tablet & Mobile:** Open on an Android tablet and verify the collapsible sidebar, touch targets, and dark/light mode toggle.
