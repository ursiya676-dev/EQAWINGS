# Eqawings — Public Website + Integrated Business Management Platform (Phase 2)

This repository contains the upgraded **Eqawings** platform integrating a responsive **Admin Business Management Dashboard** (`/admin/*`) directly alongside the preserved **Eqawings Public Website** (`/`, `/about`, `/services`, `/contact`).

## What Is Included in Phase 2
- **Preserved Public Website:** Exact Eqawings design, 4 verticals (`Trading & Financial Knowledge`, `Social Media Agency`, `Education`, `Books`), optimized static images in `public/images/`, interactive Service Modal, and Connect form.
- **Admin Dashboard UI & Routing (`/admin/*`):**
  - `/admin/login` (invite-only login UI, password reset screen, no public admin registration)
  - `/admin/dashboard` (KPI overview, live local inquiry count, real-data chart empty state)
  - `/admin/customers` (search, status filter, add modal, confirmation dialog)
  - `/admin/leads` (syncs inquiries submitted from the public site, Table & Pipeline views)
  - `/admin/projects` (project status/priority filters, progress bars, create modal)
  - `/admin/finance` (strictly zero fake financial figures; live Recharts chart on actual entries)
  - `/admin/team` (Super Admin / Manager / Employee RBAC overview)
  - `/admin/content` (Website CMS draft editor for Hero, Services, Banners, Contact & Footer)
  - `/admin/settings` (Business profile, Security checklist, Activity log shell)
- **Android Tablet & Mobile Ready:** Collapsible sidebar drawer, 44px touch targets, dark/light mode toggle, responsive tables.
- **Netlify Ready:** `netlify.toml` configured with `npm run build`, `dist` publish directory, SPA `/* -> /index.html` redirect, and security headers.

## Local Development
```bash
npm install
npm run dev
```

## Production Build Verification
```bash
npm run build
```

## Deploying to Netlify (via GitHub)
1. Push all files from this folder to your `ursiya676-dev/EQAWINGS` repository.
2. Netlify will automatically read `netlify.toml`, run `npm run build`, and publish `dist`.
3. Next: **Phase 3** will connect Supabase PostgreSQL, SQL migrations, and Row Level Security (RLS).
