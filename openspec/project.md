# BYOA — scala-byoa

A clone of the **pre-Laravel** BYOA product (the Next.js/Supabase build live at
`curate-your-own-network.stussysenik.com`), rebuilt on a Scala-centric stack with
an eye toward later native mobile clients.

## Stack (decided, working)

| Layer | Tech | Where |
|---|---|---|
| Shared domain | Scala 3 cross-project (JVM + Scala.js) — preview fallback chain, partitioning, save validation, **written once** | `shared/` |
| Backend | Play 3 (Scala 3) JSON API, in-memory repo + JSON file persistence (`backend/data/cards.json`), OpenGraph/YouTube link enrichment | `backend/` |
| Frontend | Vite + React 18 + TS. **XState v5 feedMachine is the central decision machine**; Effect.ts owns all network I/O; UI is a pure projection of machine snapshots | `frontend/` |
| Styling | UnoCSS with tachyons-style shortcuts (`pa3 br3 f6 fw6`) + styled-components for stateful shells | `frontend/uno.config.ts` |
| Scala.js bridge | `sbt sharedJS/fullLinkJS` emits `frontend/src/shared-scala/main.js` (ES module, committed); typed via sibling `main.d.ts`; JSON-string interop boundary | `shared/js/` |

## Commands

- Backend: `sbt backend/run` (→ :9000) — shared tests: `sbt sharedJVM/test`
- Frontend: `cd frontend && npm run dev` (→ :5173, **or :5174 if another Vite is running**; proxies `/api` → :9000)
- Regenerate shared JS after touching `shared/`: `sbt sharedJS/fullLinkJS`
- Typecheck: `cd frontend && npx tsc -b` · Build: `npm run build`

## Conventions

- Business rules live in `shared/` (Scala) or the machine (`frontend/src/machine/feedMachine.ts`) — never in components or controllers.
- Components receive snapshot data + dispatch intents; no fetches, no derived business flags.
- API envelope: `{ data, meta: { total, page, perPage } }`; modes via `?archived=1` / `?trashed=1`; search via `?q=`.
