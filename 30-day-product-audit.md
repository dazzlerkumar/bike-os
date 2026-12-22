# Tripmeter 30-Day Product Audit

Audit date: 2026-12-22
Repo span: 2026-11-23 (`400e7f3`) to 2026-12-12 (`3543096`) — 29 days, 24 commits, version `1.0.0`.
Baseline verification: `npm test` (10/10 pass), `npm run lint` (Biome: 66 files, 0 issues), `npx tsc --noEmit` (clean).

---

## 1. What does Tripmeter currently do?

Offline-capable two-wheeler ownership OS and showroom Pre-Delivery Inspection (PDI) PWA built on Next.js 16 (App Router, Turbopack, React 19, TypeScript, Tailwind CSS v4), IndexedDB, optional Supabase Postgres/Auth/RLS sync.

Current capabilities across routes:

- **Landing (`/`)**: Entry links to `/garage` and `/pdi`, positioning copy (offline ready, zero login, local storage).
- **Public PDI checklist (`/pdi`)**: No-login 67-point walk-around across 10 zones (`paperwork`, `front`, `left-side`, `engine-fluids`, `rear`, `right-side`, `controls-cockpit`, `fuel-extras`, `test-ride`, `handover`). Filters items by bike setup (`drive`, `brakes`, `tyres`, `cooling`, `start`, `fuelSystem`). Captures item state (`ok`/`issue`/`na`), severity (`fix_before_delivery`/`get_in_writing`/`cosmetic`), notes, compressed JPEG photos, baseline readings (VIN, engine no, odometer, tyre PSI, oil level, first free service note). Generates WhatsApp/clipboard dealer report, print/PDF certificate with signature blocks, JSON-LD (`HowTo`/`FAQPage`) SEO guide, and 1-tap bridge into Garage (`/garage/bikes/new?fromPdi=<id>`).
- **Garage dashboard (`/garage`, `/garage/bikes/new`, `/garage/bikes/[id]`)**: Multi-bike profiles with 5 Indian-market presets (`presets.ts`), photo upload, legal/registration IDs, specs, `active`/`sold`/`archived` status, header bike switcher. Shows current odometer (max across fuel, service, expenses), Next Due urgency card, last/5-tank/lifetime mileage and range, running cost/km, riding pace, Day-Zero PDI snapshot card.
- **Fuel logbook (`/garage/fuel`, `FuelSheet`)**: Quick fill-up logging with 2-of-3 auto-calc (`solveFuelFields`), full/partial/missed-fill tank-to-tank mileage math, fuel grade (`regular`/`premium`/`e20`), station/notes, anomaly warnings, edit/delete with recalculation, 6-month spend bar chart, CSV export, PWA shortcut (`/garage/fuel?action=add`).
- **Service tracker (`/garage/service`)**: Default schedule seeding (parses PDI first-free-service note), custom km/day items, urgency states (`ok`/`due_soon`/`overdue`), visit logging with bill photo that auto-resets selected item intervals and writes linked expense.
- **Expense ledger (`/garage/expenses`)**: Unified ledger auto-ingesting fuel, service, and bought wishlist items, plus manual quick-add across 9 categories with receipt photo, category filter, running and ownership cost/km, CSV export.
- **Document vault (`/garage/docs`)**: Tracks `insurance`, `puc`, `rc`, `dl`, `warranty`, `other` with expiry urgency (`valid`/`expiring_soon`/`expired`/`no_expiry`) and compressed photo attachment.
- **Accessories wishlist (`/garage/wishlist`)**: Priority/status workflow (`wishlist`/`ordered`/`bought`/`installed`), pending and high-priority totals, bought-to-expense conversion.
- **Account, offline, backup, sync (`/account`, `public/sw.js`, `src/app/manifest.ts`)**: Dual IndexedDB (`tripmeter-os-db` v2, `tripmeter-pdi-db` v1) with `localStorage` fallback. Production service worker caches app shell and static assets. JSON backup export/import (v1/v2). Optional Supabase cloud sync via outbox queue + Google OAuth (`/auth/callback`).

---

## 2. Which features are fully functional?

- **Public PDI inspection flow** (`src/components/pdi/*`, `src/lib/pdi-data.ts`, `src/lib/pdi-storage.ts`): Setup filtering, 67 checks across 10 zones, issue severity/notes/photos, local resume, WhatsApp/share/clipboard export, print/PDF certificate, JSON-LD SEO.
- **Bike profile CRUD & multi-bike switching** (`bike-form.tsx`, `bike-detail-client.tsx`, `cockpit-shell.tsx`): Create/edit/soft-delete bikes, preset fill, photo compression, status toggle, active bike switching with deletion reassignment.
- **Fuel logging & mileage engine** (`fuel-sheet.tsx`, `fuel-logbook-client.tsx`, `stats.ts`): 2-of-3 auto-calc, partial-fill accumulation, missed-fill window reset, soft-delete exclusion, anomaly warnings, edit/delete with linked expense sync, CSV export. Tested in `stats.test.ts`.
- **Dashboard calculations** (`garage-dashboard.tsx`, `stats.ts`): Current odometer across fuel/service/expenses, last/rolling-5/lifetime km/L, delta %, estimated range, monthly spend, running cost/km, riding pace, PDI snapshot display.
- **PDI-to-Garage metadata bridge** (`pdi-bridge.ts`, `new-bike-client.tsx`): Maps make/model (including multi-word `Royal Enfield`), dealer, odometer, VIN, engine no, tyre PSI, setup specs, first free service note, flagged issue text. Tested in `pdi-bridge.test.ts`.
- **Service schedule & visits** (`service-client.tsx`, `storage.ts`): Default seeding, custom items, status classification, visit logging resets selected item intervals, bill photo preview, linked expense creation/deletion.
- **Unified expense ledger** (`expenses-client.tsx`, `storage.ts`): Auto-links fuel/service/wishlist entries, manual add/delete, category filter, receipt preview, CSV export.
- **Document vault** (`docs-client.tsx`): Add/delete documents, expiry status calculation, compressed photo preview.
- **Wishlist workflow** (`wishlist-client.tsx`): Add/delete, totals by priority, status toggle, bought-to-expense creation (and removal when reverted to `wishlist`/`ordered`).
- **JSON backup export/import** (`export.ts`): Exports/imports v1 and v2 bundles covering profile, bikes, fuel logs, PDI snapshots, service items/visits, expenses, documents, wishlist.
- **Static build health**: Unit tests (10/10), Biome lint (0 errors), TypeScript check (0 errors).

---

## 3. Which features are incomplete or unreliable?

### High impact

- **Cold-load splash blocks every route** (`src/app/layout.tsx:58`, `src/components/odometer/site-odometer-loader.tsx`, `src/components/odometer/odometer-loading-screen.tsx`): Full-screen animation runs ~2.45s (`1950ms` + `500ms` exit) on every cold load, including `/garage/fuel?action=add` shortcut. No session guard, no `prefers-reduced-motion` check, keyboard-only skip (`Escape`/`Space` — unusable on mobile touch).
- **Apple OAuth claimed but disabled**: `README.md:15` (and setup step line 35) and `src/components/os/account-client.tsx:205` state "Google & Apple OAuth sync". Apple button in `account-client.tsx:267-275` is commented out.
- **Silent cloud sync failures** (`src/lib/os/sync.ts:648-731`):
  - Pull errors on Milestone 3 tables (`service_items`, `service_visits`, `expenses`, `documents`, `wishlist_items`) silently resolve to `[]` (line 706). Missing `002_milestone3_modules.sql` reports `status: "synced"` with zero warning.
  - Failed outbox pushes increment `retryCount` and record `lastError` (`sync.ts:650-651`), never surfaced in UI. Only `outboxCount` is shown (`account-client.tsx:187`).
- **Broken sign-out / account isolation** (`sync.ts:774-780`, `storage.ts:1210-1222`): `signOutCloud()` switches local profile to `guest` but keeps previous user's bikes, logs, photos, and pending outbox items on device. Signing in with another account claims and uploads previous user's records.
- **Last-write-wins sync can clobber unsynced local edits** (`storage.ts:1113`): `mergeCloudRecords` overwrites local records whenever `remote.updatedAt > local.updatedAt` without checking pending outbox items; `lastSyncedAt` cursor relies on client clock (`Date.now()`).
- **No reminder notifications**: PRD DR-3 (P1) unbuilt. Zero `Notification` API or push code in `src/` or `public/`. Service/doc urgency visible only if user opens app manually.

### Medium impact

- **Broken distance/volume units** (`account-client.tsx:332`, `garage-dashboard.tsx:224`): User can select `mi`, only odometer unit label changes. `stats.ts`, `fuel-sheet.tsx`, `fuel-logbook-client.tsx`, `service-client.tsx`, and `export.ts` hardcode `km`, `L`, `km/L` with no conversion. `volumeUnit` has no UI control.
- **Dual diverging document expiry sources**: Insurance/PUC expiry stored in both `bike.identityIds` (`bike-form.tsx`) and `documents` (`docs-client.tsx`). `garage-dashboard.tsx` renders badge pills from `bike.identityIds` and Next Due card from `documents` — no sync between them.
- **PDI photos dropped on import & never cloud-synced** (`pdi-bridge.ts`): `mapInspectionToBikeDraft()` drops `ans.photos`. Inspections live solely in `tripmeter-pdi-db` with no Supabase table or backup bundle export.
- **ID remap misses foreign references** (`storage.ts:948-1097`): `claimGuestWorkspaceForCloudUser()` remaps non-UUID `id`/`bikeId`, does not remap `expenses.sourceId` or `service_visits.itemsDone`.
- **Service delete leaves stale intervals** (`storage.ts:669-680`): Deleting a `service_visit` removes its linked expense, does not revert `lastDoneOdometerKm`/`lastDoneDate` on affected `service_items`.
- **No edit UI for 5 modules**: Only `fuel_log` and `bike` support editing. `service_item`, `service_visit`, `expense`, `document`, and `wishlist_item` (beyond status) are add/delete only. Manual expenses hardcode `spentAt: Date.now()` (`expenses-client.tsx:84`); wishlist purchase conversion hardcodes `spentAt: Date.now()` (`storage.ts:835`).
- **Base64 photos embedded in DB & JSON**: `photoDataUrl`, `billPhotoDataUrl`, `receiptPhotoDataUrl`, `attachmentDataUrl` stored as base64 JPEG strings inside IndexedDB and Postgres `text` columns instead of object storage. Bloats sync payloads, backups, and `localStorage` fallback quota risk.
- **Unbounded `backfillFuelExpenses` trigger** (`use-garage-data.ts:155-169`): Effect runs on active bike whenever `bikeLogsCount > linkedFuelCount`, calling `reload()`; does not backfill inactive bikes and silently skips if write fails.
- **Incomplete JSON import feedback & timestamp mutation** (`account-client.tsx:144-146`, `export.ts:149-234`): Import notice ignores service, document, wishlist, and expense counts. Re-importing writes through `save*`, overwriting `updatedAt` to `Date.now()`.

### Low impact / polish / gaps

- **Missing PRD items**: Hindi PDI (PDI-10, P1), service history filter by item & per-item costs (ST-6/ST-3), wishlist images (AW-4, P1), quick "Add Expense" button directly on home dashboard (HD-4), PDF resale report & share link (DP-6/DP-7, P2).
- **Minimal test coverage**: Zero tests for `storage.ts`, `sync.ts`, `export.ts`, `/auth/callback`, or any UI component. `node --test` prints `MODULE_TYPELESS_PACKAGE_JSON` warning (`package.json` lacks `"type": "module"`).
- **PWA manifest gaps** (`src/app/manifest.ts`): Only `1024x1024` PNG + SVG declared; missing standard `192x192`/`512x512` and `maskable` icons.
- **Accessibility & dark-mode issues**: `viewport` sets `maximumScale: 1` (`src/app/layout.tsx:20`, blocks pinch-zoom). `.dark` tokens exist in `globals.css` with no toggle UI; `OdometerLoadingScreen` hardcodes `bg-polar-white` flash.
- **Landing copy drift** (`src/app/page.tsx`): Highlights "Zero Login" and "Data saved locally on your device" without mentioning optional cloud sync on `/account`.
- **Pace projection skew** (`stats.ts:218-221`): `avgDailyKm` starts from `bike.purchaseDate` when set, understating riding pace for bikes purchased before logging started. `computeBikeStats` calls `Date.now()` inside `useMemo` (`use-garage-data.ts:208`).

---

## 4. Who is the primary user?

Indian solo two-wheeler owner taking delivery of or actively maintaining one primary motorcycle or scooter (built initially for owner-builder). Evidence from codebase:

- All 5 presets in `src/lib/os/presets.ts` are Indian-market models (RE Hunter 350, RE Himalayan 450, KTM Duke 390, Honda Activa 6G, Yamaha R15 V4).
- Default currency `INR`, formatting locale `en-IN`, fuel grade `e20`, docs for `PUC`/`RC`/`DL`, WhatsApp dealer share, free-service countdown.
- Two moments for same user:
  1. **Day-zero buyer** (one-time, high stakes): inspecting a new vehicle at a showroom before signing delivery (`/pdi`). Needs offline checklist + dealer-ready defect proof.
  2. **Daily/weekly owner** (recurring habit): logging petrol fills one-handed at the pump, checking next service/document due, tracking real cost/km (`/garage`).

Secondary (friends via cloud sync) and tertiary (public SEO visitors on `/pdi`) users are supported in architecture, not yet validated by production usage data.

---

## 5. What is the single biggest problem preventing that user from getting value?

**Feature breadth outpaced daily-loop trust: silent sync/data-loss risks and zero error surfacing prevent the user from relying on Tripmeter as single source of truth.**

In 19 days of rapid feature builds, product shipped 8 modules plus OAuth sync (`001` + `002` migrations), yet core reliability guarantees fail silently:

- Missing `002_milestone3_modules.sql` reports "synced" while pulling empty arrays for 5 of 8 modules.
- Failed outbox writes never show error text in UI.
- Signing out leaves account data and queued writes on device, ready to merge into another account.
- Apple OAuth is advertised in docs and copy while commented out in code.
- Base64 photos sit inside Postgres/IndexedDB rows instead of object storage.
- PDI defect photos are dropped when importing into Garage, and edits are impossible across service, expenses, docs, and wishlist.

Result: a rider can use `/pdi` once safely, but trusting Tripmeter with months of ownership records across devices risks silent data loss or confusion. Secondary drag compounding this: zero reminders (user must remember to open app) and a 2.45s splash blocking every cold open.

---

## 6. What is the smallest improvement that would make the product noticeably better?

**Restrict `SiteOdometerLoader` to first visit per session on `/` (or remove it from `/garage/*` and `/pdi`).**

Change scope: ~5–10 lines in `src/components/odometer/site-odometer-loader.tsx` (check `sessionStorage` flag + skip non-`/` routes + respect `prefers-reduced-motion`).

Why this is smallest highest-impact fix:

- Cuts ~2.45 seconds of mandatory dead wait on every cold open — most noticeably when launching `/garage/fuel?action=add` at a petrol pump or reopening `/pdi` at a showroom.
- Directly serves PRD Goal 1 ("log a fill-up in under 10 seconds") and eliminates mobile splash frustration (currently no touch-to-skip).
- Zero schema migrations, zero sync risk, zero UI redesign, verifiable in minutes.

Immediate next small follow-ups (separate PRs, not part of this single change):

1. Surface `sync.ts` Milestone 3 pull errors and `outbox` `lastError` messages in `account-client.tsx` instead of swallowing them.
2. Remove "Apple OAuth" copy from `README.md` and `account-client.tsx` until Apple provider is enabled.
