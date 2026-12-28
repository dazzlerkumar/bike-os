# 2026 Smart RC / Rider Licence Card — Discovery Brief

Status: Approved at Gate 1 (Architecture) · Slice 1 Implemented (hardening fixes applied)
Owner: Product Manager
Reference Prototype: `2026-smart-rc-card.html` (session artifact)

## Recommendation

- **Decision**: `BUILD NOW` (smaller slice: public self-declared C first, then Garage auto-fill B on same renderer)
- **Horizon**: Near-term seasonal launch (Dec 2026–Jan 2027), evergreen reuse via year/lifetime switch

## Problem & User Moment

Riders want shareable 2026 recap card distinct from market passport-booklet clones. Tripmeter needs low-friction public acquisition hook turning casual IG/WhatsApp visitors into `/garage` and `/pdi` users without breaking offline-first, zero-login trust.

Smart RC / Indian Driving Licence metaphor fits `tripmeter` brand natively (`polar-white`, `glacier-blue`, `racing-red`), balances witty bike-culture humour + honest ownership math + bike flex, and works for both logged owners and first-time visitors.

## Evidence

- **PRD alignment**: Advances `BP-6` (shareable bike card, P2) and `Stage 6` (annual cost summary). Respects v1 non-goals (no social feed, no leaderboards, no backend user graph).
- **Codebase state**:
  - `src/lib/os/presets.ts` holds 5 Indian two-wheeler presets (`Hunter 350`, `Himalayan 450`, `390 Duke`, `Activa 6G`, `YZF-R15 V4`).
  - `src/lib/image-compress.ts` already compresses local photos client-side.
  - `src/lib/os/stats.ts` computes distance, spend, mileage, `fuelCostPerKm` for Garage auto-fill slice.
  - `src/app/globals.css` already defines `polar-white`, `glacier-blue`, `racing-red`.
  - `30-day-product-audit.md` flags 2.45s cold-load splash (`SiteOdometerLoader`) and hardcoded `km`/`L` units.
- **External benchmarks**: Flighty Passport, Fuelio Year in Review, Strava Year in Sport prove seasonal recap cards drive organic shares when exportable as 9:16 stories with identity + blunt stats.

## Core Experience (3-Step Flow at `/card/2026`)

1. **Step 1 — Showcase (`intro`)**:
   - Opens straight onto sample flippable **Smart RC Card** (ISO ID-1 ratio `1.586:1`) so visitors feel product before typing.
   - Tap card to flip front/back.
   - Primary CTA below: `Create mine` (plus `Resume my card` when saved local draft exists).
2. **Step 2 — Self-Declared Form (`form`, <30s on 360px mobile)**:
   - Core inputs (required):
     - Owner Name (`text`, max 28 chars)
     - Maker (`text`, free entry, no dropdown)
     - Model (`text`, free entry, no dropdown)
     - 2026 Distance (`number`, `km`, `> 0`)
     - Total 2026 Spend (`number`, `INR`, `>= 0`; helper: fuel + service + mods)
     - Riding Since Year (`number`, `1970–2026`)
     - Motorcycle Class (`select`: `ADV`, `CLS`, `STR`, `SPT`, `TRG`, `OFF`, `SCT`, `EV`, `MCW`, or `Auto` from model)
     - Your photo with bike (required local file picker via `image-compress.ts`; never uploaded)
   - In-form Roast / Title box: shows random witty title + back-card line with 1-tap `Shuffle` button.
   - Optional / collapsible inputs:
     - City Code (`text`, e.g. `UP32`, `MH14`; defaults to `BH` when blank; no full reg plate collected)
     - Handle (`text`, e.g. `@rider`)
     - Challans Count (`number`, default `0`)
     - Accidents Count (`number`, default `0`)
     - Avg Mileage (`km/L`) or Fuel Spent (`INR`) (optional; baseline used if blank, marked `EST.`)
     - Custom Back-Card Line (`text`, max 40 chars; overrides auto-roast line)
   - Submit CTA: `Preview my card` (inline validation on missing core fields).
3. **Step 3 — Preview & Share (`preview`)**:
   - Interactive 3D flip card (`Front` + `Back`) + `9:16 Story View` stacked export layout.
   - Actions: `Share 9:16 Story` (Web Share API file share w/ download fallback), `Download PNG`, `Copy Caption`, `Edit details`.
   - Non-blocking conversion CTAs below: `Auto-track 2027 in Garage` (`/garage`) and `Buying a bike? Launch PDI` (`/pdi`).

## Rollout Slices

- **Slice 1 (MVP — Public Self-Declared C)**:
  - Public zero-login route (suggested `/2026` or `/card` — lock at Gate 1).
  - Form + live 3D flippable Smart RC preview + 9:16 PNG download / Web Share.
  - Draft persisted in `localStorage` only. Zero DB migrations, zero cloud uploads.
  - Exclude route from `SiteOdometerLoader` 2.45s splash.
- **Slice 2 (Fast Follow — Garage Auto-Fill B)**:
  - `Fill from my Garage` toggle / route entry (`/garage/card`).
  - Pulls `Bike`, `FuelLog`, `ServiceVisit`, `Expense`, `DocumentRecord`, `PdiSnapshot` for `2026` or `Lifetime`.
  - Upgrades badge to `LOGBOOK VERIFIED`. Same pure card renderer.

## Explicit Non-Goals (v1)

- No Top Speed input or speed-flex metrics (brand/safety positioning: smart ownership, not reckless riding).
- No server-side image storage, public tokenized URLs, or new Supabase tables/RLS.
- No login wall, email capture, or social feed/leaderboards.
- No multi-photo gallery or video export (1 bike photo, 1 static 9:16 PNG).
- No passport booklet layout.
- No automatic conversion to `mi`/`gal` yet (explicitly labeled `km`/`L`/`INR` until existing unit bug fixed).

## Hidden Cost / Complexity

- **Domain**: Low — pure card view-model mapper, roast selector, reg-number masker, presets reuse (`src/lib/os/`).
- **Sync / DB / RLS**: Zero for Slice 1 & Slice 2 (100% client-side).
- **UI / Mobile / Export**: Medium — 3D flip + holographic sheen polish on iOS Safari; 9:16 PNG export fidelity (fonts, rounded images, shadows, CORS-free local base64 photo). Library choice (`html-to-image` vs native Canvas 2D) requires Gate 1 approval if adding package.
- **Privacy / Security**: Reg No. masked by default; never read/render `chassisVin`, `engineNumber`, or `policyNumber` in public share output. Photo stays strictly in browser memory/`localStorage`.
- **Maintenance**: Yearly string rollover (`2026` -> config constant) so card stays reusable for 2027+.

## Success Check

- Completion rate: visitors entering form -> generating card -> tapping `Download PNG` or `Share`.
- Funnel signal: click-through from recap CTAs to `/garage` and `/pdi`.
- Qualitative: friends/riders actually repost 9:16 card to IG Story / WhatsApp Status without manual cropping.

## Alternatives Considered

- **Pure Garage-only (B only)**: Rejected for Slice 1 — repo launched Nov 23, 2026, so most users have <5 weeks of data.
- **Tokenized public URLs (like `/e/[token]`)**: Deferred — adds DB/storage/RLS surface and moderation risk for zero Slice 1 benefit vs instant PNG share.
- **Passport / Poster / Pannier / Jacket formats**: Explored in prototypes; rejected in favour of Smart RC / DL card.

## Gate 1 Decisions (Locked)

1. Route slug: `/card/2026`.
2. PNG export: zero-dependency HTML5 Canvas 2D renderer (`1080 x 1920`, exact 9:16).
3. Scope: Slice 1 only (public self-declared form + flippable Smart RC card + 9:16 PNG share/download + `localStorage` draft). Slice 2 (`Fill from Garage`) deferred.
4. Splash screen: `SiteOdometerLoader` already runs only on `["/", "/pdi"]`, so `/card/2026` skips it with zero changes to loader.
