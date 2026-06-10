# Tasks — utilitarian-identity-and-launch

## 1. Design identity (utilitarian, high-contrast)
- [x] 1.1 Decide accent (electric blue `#0044FF` vs keep orange) + lock palette tokens in `uno.config.ts` theme — **chose `#0044FF`**
- [x] 1.2 Re-skin `CardPreview`: hairline border, 4–6px radius, flat hover (border→ink), mono meta row
- [x] 1.3 Tag pills → bordered mono chips (kept the deterministic hue as a 2px left tick)
- [x] 1.4 TopBar: mono nav with live counts per mode; search field went mono (serif is notes-only now)
- [x] 1.5 FeedGrid: mono-caps section labels for visual/no-preview groups
- [x] 1.6 Re-skin modals (Add, Detail), FAB→square accent button, Empty/Error/Loading states
- [x] 1.7 Fix detail-modal title overflow (`min-w-0`); add `name`/`id` to search input
- [x] 1.8 Screenshot pass vs reference: confirmed it reads as BYOA, not mymind

## 2. Data-loading feel & fidelity
- [x] 2.1 Backend: enrichment is async — POST returns `processing:true` card immediately; enriches on a background Future; repo patched on completion
- [x] 2.2 Frontend: `pollProcessing` callback actor invoked in `success`, polls `GET /api/cards/:id` every 2s while cards are processing, merges via `CARD_REFRESHED`
- [x] 2.3 Replaced `example.com` seed URLs with real scrapeable URLs; re-seeded
- [x] 2.4 Card-type treatments: video duration chip, social engagement row, product price, book author (+ article reading time)
- [x] 2.5 Verified in browser: async save (GitHub URL → processing → OG preview lands), archive→restore counts, trash→delete-forever, edit-save round-trip. Pagination append covered by machine test (24-card page > 13 seeds).

## 3. Tests
- [x] 3.1 vitest set up in `frontend` (node env; machine actors mocked via `.provide`)
- [x] 3.2 feedMachine tests: load→success/empty, failure→RETRY, SEARCH/CHANGE_MODE reload, SUBMIT_SAVE happy + failure, NEXT_PAGE appends, CARD_REFRESHED merge, count bookkeeping (10 tests)
- [x] 3.3 Scala.js bridge tests (preview/partition/validate round-trip, 9 tests)
- [x] 3.4 Play controller spec: list envelope+counts, create 422, async-create contract, patch archive, delete twice = gone (6 tests, parasitic EC)
- [x] 3.5 Verification gate: `sbt sharedJVM/test` + `sbt backend/test` + `tsc -b` + `vitest run` + `vite build` — all green

## 4. Ship
- [x] 4.1 Created private GitHub repo `stussysenik/scala-byoa`, pushed `main`
- [ ] 4.2 Backend deploy: `backend/Dockerfile` written + `sbt backend/stage` verified — **needs the Coolify/Hetzner box (operator credentials); build from repo root: `docker build -f backend/Dockerfile -t byoa-backend .`**
- [ ] 4.3 Vercel: `frontend/vercel.json` rewrite written — **deploy after the API host exists (`vercel link` + update the rewrite destination), else the site ships broken**
- [ ] 4.4 Point a subdomain (e.g. `byoa-scala.stussysenik.com`) at the Vercel deployment — **DNS, owner action**
- [x] 4.5 README: architecture diagram, dev quickstart, API table, deploy notes
