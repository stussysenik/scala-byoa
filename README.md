# BYOA — scala-byoa

A visual knowledge engine (mymind-style "curate your own network"), rebuilt on a
Scala-centric, state-machine-first stack:

- **`shared/`** — Scala 3 cross-project: domain rules (preview fallback chain,
  card partitioning, save validation) written once, compiled for the **JVM**
  (Play) and the **browser** (Scala.js → `frontend/src/shared-scala/main.js`).
- **`backend/`** — Play 3 JSON API: cards CRUD, pagination, search,
  archive/trash, OpenGraph/YouTube link enrichment. In-memory repo persisted to
  `backend/data/cards.json`, seeded on first run.
- **`frontend/`** — Vite + React 18. **XState v5 `feedMachine` is the central
  decision machine**; **Effect.ts** owns all network I/O (retry/timeout/typed
  errors); the UI is a pure projection of machine snapshots. Styling is UnoCSS
  with tachyons-style atoms + styled-components.

## Run it

```bash
sbt backend/run            # Play API on :9000 (seeds demo cards)
cd frontend && npm i && npm run dev   # Vite on :5173 (proxies /api → :9000)
```

After touching `shared/`: `sbt sharedJS/fullLinkJS` regenerates the browser module.

Verify: `sbt sharedJVM/test` · `cd frontend && npx tsc -b && npm run build`

## Status / next

Working v0 (feed, save+enrich, search, archive/trash, detail modal) verified
end-to-end in the browser. The follow-up work — a distinct utilitarian
high-contrast design identity, async enrichment polish, machine tests, and
Vercel + JVM-host deployment — is specced in
[`openspec/changes/utilitarian-identity-and-launch/`](openspec/changes/utilitarian-identity-and-launch/).
