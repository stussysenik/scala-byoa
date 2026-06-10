# Design notes — utilitarian-identity-and-launch

## Design identity: how to de-lineate from mymind

mymind's voice = warm cream, soft shadows, serif romance, pastel pills.
BYOA's voice = **instrument, not mood board**: the content supplies all the
color; the chrome is monochrome, precise, labeled.

Concretely:

| Element | mymind (current v0) | BYOA target |
|---|---|---|
| Canvas | cream `#F7F6F3` | near-white `#FAFAFA` |
| Card | white, soft shadow, 14px radius, hover-lift | flat, 1px `#E2E2E2` hairline, 4–6px radius, hover = border→`#111` |
| Meta text | gray sans | **mono caps** (`JetBrains Mono`), `#111`/`#888` only |
| Tags | pastel pills | bordered mono chips |
| Accent | orange `#FF6B4A` everywhere | ONE accent, used only for: FAB, active mode, links, save button |
| Serif | logo + titles + notes | notes' body text only (the single "human" moment) |
| Grouping | implicit | visible mono section headers — the algorithm is the brand |

Keep: masonry rhythm, image-first cards, instant-feel saving, zero-noise layout.

## Async enrichment flow (task 2.1/2.2)

```
POST /api/cards ──> insert(processing:true) ──> 201 immediately
                      └─ Future: enrich(url) ──> repo.update(metadata, imageUrl, type)
machine: success state invokes `pollProcessing` actor when
         ctx.cards.some(PreviewLoading) — every 2s fetch those ids,
         dispatch updates; actor stops when none are loading.
```

The shared Scala `PreviewLogic` already classifies `processing` cards as
`PreviewLoading` and keeps them in the visual group — no domain change needed.

## Bundle size (known, accepted for now)

`main.js` (Scala.js + play-json) ≈ 765KB min / 227KB gz. Options if it ever
matters: dynamic-import the module before first machine event, or swap
play-json for a hand-rolled lenient reader in `shared`. Not worth it yet.

## Deploy topology

Vercel = static frontend + rewrite. Play = JVM host (Coolify box already runs
the Laravel version; one more container is the cheap path). `data/cards.json`
needs a persistent volume — or switch the repo to SQLite in the same change if
the volume is annoying.
