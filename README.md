# BYOA — scala-byoa

**Build Your Own Archive** — a visual knowledge engine (a "curate your own
network" / mymind-style save-anything tool), rebuilt on a Scala-centric,
state-machine-first stack. Paste a URL or a note; the app enriches it into a
typed card (video, social, product, book, article, image, note) and files it
into a masonry feed with search, archive, and trash.

This is the third incarnation of the product (after a Next.js/Supabase version
and a Laravel version) — this one exists to prove a specific architecture:
**domain rules written once in Scala, executed on both the JVM and in the
browser, with the UI as a pure projection of an XState machine.**

## Architecture

```
                ┌──────────────────────────────────────────────┐
                │  shared/  (Scala 3 cross-project)            │
                │  PreviewLogic · card partitioning · save     │
                │  validation — ONE source of truth            │
                └───────┬──────────────────────┬───────────────┘
              compiled to JVM        compiled to JS (Scala.js ESModule)
                        │                      │
        ┌───────────────▼────────┐   ┌─────────▼──────────────────────┐
        │  backend/  Play 3      │   │  frontend/  Vite + React 19    │
        │  JSON API on :9000     │   │  src/shared-scala/main.js      │
        │  CRUD · pagination ·   │   │                                │
        │  search · archive/     │   │  XState v5 feedMachine ───────┐│
        │  trash · async link    │◄──┤  (the ONLY decision-maker)    ││
        │  enrichment (OpenGraph │   │  Effect.ts owns all I/O       ││
        │  + YouTube oEmbed)     │   │  (retry · timeout · typed     ││
        │  JSON-file repo        │   │  errors)                      ││
        └────────────────────────┘   │  React = snapshot projection ◄┘│
                                     └────────────────────────────────┘
```

- **`shared/`** — Scala 3 cross-project (`crossProject(JVMPlatform, JSPlatform)`).
  The preview fallback chain (image → oEmbed thumb → favicon → none), the
  visual/no-preview card partitioning, and save validation are written once and
  compiled for the JVM (used by Play) **and** to an ES module via Scala.js
  (`frontend/src/shared-scala/main.js`, committed so Vercel never needs sbt).
  Tested with munit.
- **`backend/`** — Play 3 JSON-only API (no Twirl, no router noise): cards
  CRUD, pagination, search, archive/trash with soft-delete → delete-forever,
  and **async link enrichment** — `POST /api/cards` returns a
  `processing: true` card immediately; a background Future scrapes
  OpenGraph/oEmbed and patches the card when done. In-memory repo persisted to
  `backend/data/cards.json`, seeded with real scrapeable URLs on first run.
- **`frontend/`** — Vite + React 19.
  - **XState v5 `feedMachine`** is the central decision machine
    (`loading / empty / success / failure / adding / paginating`); every user
    intent is an event, and the UI renders snapshots — components contain no
    business logic. While any card is still `processing`, the `success` state
    invokes a polling actor that re-fetches those cards until previews land.
  - **Effect.ts** wraps all network I/O with retry, timeout, and typed errors.
  - **Styling**: UnoCSS (tachyons-style atoms) + styled-components.

### Design identity — "utilitarian high-contrast"

Deliberately *not* a mymind skin. The chrome is an instrument; content supplies
all the color:

- near-white paper `#FAFAFA`, near-black ink `#111111`, hairline `#E2E2E2`
  borders (no soft shadows), 4–6px radii, hover = border darkens to ink
- **JetBrains Mono caps** for all meta/labels/tags/dates; serif only for
  note-card bodies (the single "human" moment)
- ONE accent — electric blue `#0044FF` — used only for the save button, active
  mode, and links
- the card auto-grouping is a visible feature: mono section headers like
  `CARDS · 12` / `NO PREVIEW · 2`

## Quickstart (dev)

Prereqs: JDK 17+, sbt, Node 20+.

```bash
sbt backend/run                       # Play API on :9000 (seeds demo cards on first run)
cd frontend && npm i && npm run dev   # Vite on :5173 (proxies /api → :9000)
```

After touching `shared/`, regenerate the browser module:

```bash
sbt sharedJS/fullLinkJS               # emits frontend/src/shared-scala/main.js (commit it)
```

To re-seed from scratch: stop the backend and `rm backend/data/cards.json`.

## API surface

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/health` | liveness |
| `GET` | `/api/cards?mode=&q=&page=&pageSize=` | paginated envelope; `mode` = everything/archive/trash |
| `GET` | `/api/cards/:id` | single card (used by the processing poller) |
| `POST` | `/api/cards` | validates via shared Scala; returns `processing:true` instantly, enriches in background |
| `PATCH` | `/api/cards/:id` | edit / archive / restore |
| `DELETE` | `/api/cards/:id` | in trash: soft-delete; on a trashed card: delete forever |

## Tests / verification gate

```bash
sbt sharedJVM/test                    # munit — shared domain rules
sbt backend/test                      # Play controller spec
cd frontend
npx tsc -b                            # typecheck
npx vitest run                        # feedMachine + Scala.js bridge tests
npm run build                         # production build
```

All five must pass before handoff/deploy.

## Deploy topology

- **Frontend** → Vercel as a static Vite build. `frontend/vercel.json`
  rewrites `/api/*` to the Play host (placeholder
  `byoa-scala-api.stussysenik.com` — update after the backend lands). The
  Scala.js module is committed, so the Vercel build needs only Node (no
  JVM/sbt).
- **Backend** → Play can't run on Vercel; it ships as a Docker image for a
  JVM host — Coolify/Hetzner (the same box running the Laravel version) or
  Fly.io:

  ```bash
  docker build -f backend/Dockerfile -t byoa-backend .   # from the repo root
  docker run -p 9000:9000 -e APP_SECRET=<64 random chars> -v byoa-data:/app/data byoa-backend
  ```

  The volume at `/app/data` persists `cards.json` across redeploys.

## Known trade-offs

- Scala.js + play-json bundle ≈ 765 KB min / 227 KB gz. Acceptable for now;
  escape hatches: dynamic-import the module, or hand-roll a lenient JSON
  reader in `shared`.
- Persistence is a JSON file behind an in-memory repo — deliberate for v0;
  swap for SQLite if/when the deploy volume gets annoying.
- Single demo user; auth, AI tagging, and graph views are explicitly deferred
  (see `openspec/`).

## Status

Code-complete and verified: shared domain, API, frontend, design identity,
full test suite, and ship packaging are all landed on `main`. What remains is
operational only — deploy the backend image (Coolify/Fly.io), point the
`vercel.json` rewrite at the live API host, and wire DNS.

## Project log

- v0 (commit `2aa5eff`): end-to-end scaffold — feed, save+enrich, search,
  archive/trash, detail modal — verified in the browser.
- `004808c`: utilitarian design identity, async enrichment, and the full
  machine/controller test suite
  (`openspec/changes/utilitarian-identity-and-launch/`).
- `f740376`: ship packaging — backend Dockerfile, Vercel rewrite, spec
  checklist.
