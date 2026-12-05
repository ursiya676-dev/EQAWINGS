# Eqawings — Cloudflare Pages Deployment Guide

Your Eqawings platform is now 100% configured for **Cloudflare Pages** (unlimited free bandwidth, instant global CDN, SPA routing via `public/_redirects`, security headers via `public/_headers`, and Edge Function at `functions/api/invite-user.ts`).

## Step 1: Connect GitHub to Cloudflare Pages
1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com).
2. Left menu → **Workers & Pages** → **Create** → **Pages** → **Import an existing Git repository**.
3. Connect your GitHub account and select **`ursiya676-dev/EQAWINGS`**.

## Step 2: Build Settings
- **Production branch:** `main`
- **Framework preset:** `Vite`
- **Build command:** `npm run build`
- **Build output directory:** `dist`

## Step 3: Add Environment Variables (Before Clicking Deploy)
Expand **Environment variables (advanced)** and add these 3 keys:

| Variable Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://eynzsxrcgaygsxlazocs.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase `service_role` secret key (mark as **Secret/Encrypted**) |

Click **Save and Deploy**!

## Step 4: Update Supabase Redirect URL (For Password Reset)
Once Cloudflare gives you your live URL (e.g. `https://eqawings.pages.dev`):
1. Go to **Supabase Dashboard → Authentication → URL Configuration**.
2. Set **Site URL** to `https://eqawings.pages.dev` and add `https://eqawings.pages.dev/admin/reset-password` to **Redirect URLs**.
3. Open `https://eqawings.pages.dev` (public site) and `https://eqawings.pages.dev/admin/login` (hidden Admin Panel)!
