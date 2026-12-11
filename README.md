# tripmeter

Offline-capable two-wheeler ownership OS and showroom Pre-Delivery Inspection (PDI) app built with Next.js App Router, IndexedDB, and optional Supabase cloud sync.

## Features (v1.0)

- **Public PDI Checklist (`/pdi`):** No-login 67-point walk-around inspection, inline issue notes and compressed photos, WhatsApp/clipboard dealer report, print/PDF certificate, and 1-tap import into Garage.
- **Garage & Metadata (`/garage`, `/garage/bikes/*`):** Multi-motorcycle profiles, spec templates, registration/VIN/insurance/PUC metadata, bike photos, `active`/`sold`/`archived` status, Next Due urgency card, and riding pace stats.
- **Fuel Logbook (`/garage/fuel`):** Quick fill-up logging with 2-of-3 auto-calc, full/partial/missed-fill tank-to-tank mileage, cost/km, monthly spend chart, CSV export, and PWA shortcut (`/garage/fuel?action=add`).
- **Service, Expenses, Docs, Wishlist:**
  - `/garage/service`: km/time intervals, visit history with compressed bill photos, automatic interval resets.
  - `/garage/expenses`: unified ledger auto-ingesting fuel, service visits, and bought gear, receipt photos, CSV export.
  - `/garage/docs`: insurance, PUC, RC, DL, and warranty expiry tracking with photo attachments.
  - `/garage/wishlist`: priority totals and bought-to-expense conversion.
- **Offline-First & Cloud Sync (`/account`):** Device-first IndexedDB (`tripmeter-os-db`, `tripmeter-pdi-db`), service worker (`public/sw.js`), JSON backup export/import, Google OAuth and Email OTP sync with Supabase RLS.

## Tech Stack

- Next.js 16 (App Router, Turbopack, React Compiler, Cache Components)
- React 19, TypeScript 5, Tailwind CSS v4, `@base-ui/react`, `lucide-react`
- Biome for linting and formatting
- Supabase (`@supabase/supabase-js`, `@supabase/ssr`) for Postgres + Auth + RLS

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Optional cloud sync configuration (app runs in guest local mode without env vars):
   - Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - Run `supabase/migrations/001_initial_schema.sql` and `supabase/migrations/002_milestone3_modules.sql` in Supabase SQL Editor.
   - Enable Email / Google providers and add `/auth/callback` to Redirect URLs in Supabase Auth.

3. Start development server:

```bash
npm run dev
```

## Scripts

- `npm run dev`: Run dev server on port `5100`
- `npm run build`: Production build
- `npm run start`: Serve production build
- `npm test`: Run Node unit tests (`stats.test.ts`, `pdi-bridge.test.ts`)
- `npm run lint`: Run Biome checks
- `npm run format`: Format codebase with Biome
