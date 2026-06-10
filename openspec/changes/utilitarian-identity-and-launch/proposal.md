# Change: Utilitarian design identity + launch readiness

## Why

The v0 scaffold works end-to-end (feed, save+enrich, search, archive/trash,
detail modal — all driven by the XState machine and shared Scala domain), but:

1. It currently *imitates* mymind's warm cream aesthetic. The owner wants a
   **distinct identity**: minimal, utilitarian, high-contrast, so BYOA reads as
   its own product, not a mymind skin.
2. Fidelity gaps vs the reference product (`curate-your-own-network.stussysenik.com`):
   data-loading feel (skeletons → settled grid), enrichment that finishes
   *after* save (processing pulse → preview lands), richer card type treatment.
3. Nothing is deployed; no tests cover the machine; the work isn't on GitHub.

## What Changes

### 1. Design identity — "utilitarian high-contrast" (replaces cream/mymind look)
- Palette: near-white paper `#FAFAFA`, near-black ink `#111`, ONE accent
  (electric blue `#0044FF` or keep `#FF6B4A` — decide at start), hairline
  `#E2E2E2` borders instead of soft shadows.
- Typography: mono (`JetBrains Mono`) for ALL meta/labels/tags/dates (the
  utilitarian voice); keep a serif ONLY for note-card bodies; tighter scale.
- Cards: flat, 1px hairline border, small radius (4–6px), no hover-lift —
  hover = border darkens to ink. Tag pills → bordered mono chips, no pastels.
- Grid: visible section labels (`CARDS · 12`, `NO PREVIEW · 2`) in mono caps —
  make the auto-grouping a visible product feature, not just layout.
- TopBar: mono nav, counts next to modes (`EVERYTHING 12 / ARCHIVE 1 / TRASH 0`),
  search keeps the single serif moment or goes mono — pick one voice and commit.
- FAB → square accent button. Empty/error states in the same voice.

### 2. Product fidelity & data-loading feel
- Async enrichment: POST returns instantly with `metadata.processing=true`;
  backend enriches in the background; frontend polls (or SSE later) until the
  preview lands — the card "breathes" (pulse) meanwhile. The shared
  `PreviewLoading` state already models this; wire it for real.
- Replace `example.com` seed URLs with real, scrapeable URLs so every seed
  card enriches honestly; verify image fallbacks (picsum is fine as backstop).
- Card-type-specific treatments (video duration chip, social engagement row,
  product price, book author) — data is already in `metadata`.
- Verify + polish: Load more (pagination append), archive→restore round-trip,
  trash→delete-forever, edit-save round-trip. Archive PATCH was wired but only
  smoke-tested once in the browser.

### 3. Quality gates
- `frontend`: vitest tests for `feedMachine` (port the reference repo's
  `feedMachine.test.ts` patterns: load→empty/success, save flow, failure→retry,
  mode/search transitions) and for the Scala.js bridge adapters.
- Fix known nits: detail-modal title input overflow; search input needs
  `name`/`id` (a11y issue flagged by DevTools); `npm run build` chunk-size
  warning (lazy-load the Scala.js module or accept and silence).
- `backend`: controller test for list/create/patch/delete via Play test kit.

### 4. Ship
- Push to GitHub (new repo, e.g. `stussysenik/scala-byoa`).
- Vercel: deploy `frontend/` (static build; `vercel.json` rewrite of `/api/*`
  to the Play host; `VITE_API_BASE` env). **Play cannot run on Vercel** —
  deploy backend to the existing Hetzner/Coolify box (Dockerfile via
  `sbt backend/stage`) or Fly.io; decide at start of session.
- CI note: Vercel build must NOT need sbt — `frontend/src/shared-scala/main.js`
  is committed; regenerating it stays a local/CI-with-JVM step.

## Out of scope (explicitly deferred)

- Auth/multi-user (demo is single-user `demo`).
- AI tagging/embeddings (GLM/NIM keys exist in env conventions; later change).
- 3D graph view, carousels, mobile PWA/native shells.

## Impact

- Affected: all of `frontend/src/components`, `uno.config.ts`, seed data,
  `LinkEnricher`/`CardController` (async enrichment), new test files, deploy config.
- NOT affected: shared Scala domain logic, machine states/events (only new
  `processing` polling), API shape.
