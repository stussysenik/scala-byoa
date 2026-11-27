# BYOA — scala-byoa

Domain rules written once in Scala 3 run on the JVM and in the browser.

**Reviewed 2026-11-27** · 2026-06-11 → 2026-06-11 · 5 commits

- **What it is** — A save-anything knowledge engine with a Play JSON API, a React 19 frontend and a shared Scala cross-project.
- **Focus** — Writing preview fallback, card partitioning and save validation once, then proving them in both runtimes.
- **Learning outcome** — Browse, enrich, search and archive typed cards with the UI reduced to a machine snapshot.
- **Innovation** — The Scala.js module is committed to the frontend, so Vercel builds with Node alone and never installs sbt.
- **Build** — one-day build, 5 commits

## Screenshots / evidence

No captured visual surface — build output holds only Scala doc icons; no UI capture is committed.

## Run

```bash
sbt backend/run                       # Play API on :9000 (seeds demo cards on first run)
cd frontend && npm i && npm run dev   # Vite on :5173 (proxies /api → :9000)
sbt sharedJS/fullLinkJS               # emits frontend/src/shared-scala/main.js (commit it)
sbt sharedJVM/test
sbt backend/test
cd frontend
npx tsc -b
npx vitest run
npm run build
```

## Details

- XState v5 `feedMachine` is the only decision-maker; Effect.ts owns retry, timeout and typed I/O errors.
- `POST /api/cards` returns `processing: true` at once, then patches the card after background OpenGraph/oEmbed scraping.
- Chrome is near-white paper with JetBrains Mono caps and one electric-blue accent reserved for save, active mode and links.
