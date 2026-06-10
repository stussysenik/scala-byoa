# Tasks — utilitarian-identity-and-launch

## 1. Design identity (utilitarian, high-contrast)
- [ ] 1.1 Decide accent (electric blue `#0044FF` vs keep orange) + lock palette tokens in `uno.config.ts` theme
- [ ] 1.2 Re-skin `CardPreview`: hairline border, 4–6px radius, flat hover (border→ink), mono meta row
- [ ] 1.3 Tag pills → bordered mono chips (drop pastel hue hashing or keep hue only for a 2px left tick)
- [ ] 1.4 TopBar: mono nav with live counts per mode; settle the search field voice (serif vs mono)
- [ ] 1.5 FeedGrid: mono-caps section labels for visual/no-preview groups
- [ ] 1.6 Re-skin modals (Add, Detail), FAB→square accent button, Empty/Error/Loading states
- [ ] 1.7 Fix detail-modal title overflow; add `name`/`id` to search input
- [ ] 1.8 Screenshot pass vs reference: confirm it reads as BYOA, not mymind

## 2. Data-loading feel & fidelity
- [ ] 2.1 Backend: make enrichment async — POST returns `processing:true` card immediately; enrich on a background Future; PATCH repo on completion
- [ ] 2.2 Frontend: machine polls `GET /api/cards/:id` while any card has `PreviewLoading` (new invoked actor in `success`), updates via existing `EDIT/UPDATE` path
- [ ] 2.3 Replace `example.com` seed URLs with real scrapeable URLs; re-seed (`rm backend/data/cards.json`)
- [ ] 2.4 Card-type treatments: video duration chip, social engagement row, product price, book author
- [ ] 2.5 Verify in browser: Load more append, archive→restore, trash→delete-forever, edit-save round-trip

## 3. Tests
- [ ] 3.1 vitest + setup in `frontend` (machine is pure — no DOM needed; mock `fetchCards` actor via `.provide`)
- [ ] 3.2 feedMachine tests: load→success/empty, failure→RETRY, SEARCH/CHANGE_MODE reload, SUBMIT_SAVE happy + validation-fail, NEXT_PAGE appends
- [ ] 3.3 Scala.js bridge tests (partition/validate round-trip on sample cards)
- [ ] 3.4 Play controller spec: list envelope, create-validates (422), patch archive, delete twice = gone
- [ ] 3.5 Wire `sbt sharedJVM/test` + `tsc -b` + `vitest run` + `vite build` as the pre-handoff gate

## 4. Ship
- [ ] 4.1 Create GitHub repo, push `main`
- [ ] 4.2 Backend deploy: Dockerfile (`sbt backend/stage`), deploy to Coolify/Hetzner (same box as byoa.stussysenik.com) or Fly.io; set `APP_SECRET`
- [ ] 4.3 Vercel: link `frontend/`, set `VITE_API_BASE`, add `vercel.json` rewrite `/api/* → <play-host>/api/*`, deploy, smoke-test
- [ ] 4.4 Point a subdomain (e.g. `byoa-scala.stussysenik.com`) at the Vercel deployment
- [ ] 4.5 README: architecture diagram (machine-centric flow), dev quickstart, deploy notes
