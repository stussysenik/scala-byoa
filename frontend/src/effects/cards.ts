// =============================================================================
// Effects — the only place that talks to the network.
//
// Every API call is an Effect with typed errors, retry, and timeout. The
// XState machine consumes these through promise actors; React never sees a
// fetch call.
// =============================================================================

import { Context, Duration, Effect, Layer, Schedule } from 'effect'
import type { Card, CardMode, FeedError, SaveCardInput } from '../domain/card'
import { mkFeedError } from '../domain/card'
import { validateCardForSave } from '../domain/shared'

export class ApiClient extends Context.Tag('ApiClient')<
  ApiClient,
  { readonly fetch: typeof fetch }
>() {}

export const ApiClientLive = Layer.succeed(ApiClient, {
  fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
})

const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api'

const retryTransient = Schedule.exponential(Duration.millis(400)).pipe(
  Schedule.compose(Schedule.recurs(2)),
)

const jsonHeaders = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
}

export interface ModeCounts {
  readonly everything: number
  readonly archive: number
  readonly trash: number
}

export interface PaginatedCards {
  readonly cards: readonly Card[]
  readonly total: number
  readonly page: number
  readonly pageSize: number
  readonly counts: ModeCounts | null
}

const request = <A>(
  path: string,
  init: RequestInit,
  decode: (json: unknown) => A,
  errorCode: string,
): Effect.Effect<A, FeedError, ApiClient> =>
  Effect.gen(function* () {
    const client = yield* ApiClient
    return yield* Effect.tryPromise({
      try: async () => {
        const res = await client.fetch(`${API_BASE}${path}`, init)
        if (res.status === 204) return decode(null)
        const body: unknown = await res.json().catch(() => null)
        if (!res.ok) {
          const message =
            (body as { message?: string } | null)?.message ?? `HTTP ${res.status}`
          throw new Error(message)
        }
        return decode(body)
      },
      catch: (error) =>
        mkFeedError(error instanceof Error ? error.message : 'Request failed', errorCode),
    })
  })

// -----------------------------------------------------------------------------
// Queries
// -----------------------------------------------------------------------------

export const fetchFeedCards = (
  page: number,
  pageSize: number,
  mode: CardMode,
  query: string,
): Effect.Effect<PaginatedCards, FeedError, ApiClient> => {
  const params = new URLSearchParams({ page: String(page), per_page: String(pageSize) })
  if (mode === 'ARCHIVE') params.set('archived', '1')
  if (mode === 'TRASH') params.set('trashed', '1')
  if (query.trim() !== '') params.set('q', query.trim())

  return request(
    `/cards?${params}`,
    { headers: jsonHeaders },
    (json) => {
      const body = json as
        | { data?: Card[]; meta?: { total?: number; counts?: ModeCounts } }
        | Card[]
        | null
      const cards = Array.isArray(body) ? body : (body?.data ?? [])
      const total = Array.isArray(body) ? cards.length : (body?.meta?.total ?? cards.length)
      const counts = Array.isArray(body) ? null : (body?.meta?.counts ?? null)
      return { cards, total, page, pageSize, counts }
    },
    'FETCH_ERROR',
  ).pipe(
    Effect.retry(retryTransient),
    Effect.timeout(Duration.seconds(15)),
    Effect.catchTag('TimeoutException', () =>
      Effect.fail(mkFeedError('Request timed out', 'TIMEOUT_ERROR')),
    ),
  )
}

/** Single-card fetch — used by the machine's processing poller. */
export const fetchCard = (id: string): Effect.Effect<Card, FeedError, ApiClient> =>
  request(`/cards/${id}`, { headers: jsonHeaders }, decodeCard, 'FETCH_ERROR').pipe(
    Effect.timeout(Duration.seconds(15)),
    Effect.catchTag('TimeoutException', () =>
      Effect.fail(mkFeedError('Request timed out', 'TIMEOUT_ERROR')),
    ),
  )

// -----------------------------------------------------------------------------
// Mutations
// -----------------------------------------------------------------------------

const decodeCard = (json: unknown): Card => {
  const body = json as { data?: Card } | Card
  return (body as { data?: Card }).data ?? (body as Card)
}

/** Validation runs through the shared Scala domain before the wire. */
export const saveCard = (
  input: SaveCardInput,
): Effect.Effect<Card, FeedError, ApiClient> =>
  Effect.suspend(() => {
    const verdict = validateCardForSave(input)
    if (!verdict.valid) {
      return Effect.fail(mkFeedError(verdict.reason ?? 'Invalid card', 'VALIDATION_ERROR'))
    }
    return request(
      '/cards',
      { method: 'POST', headers: jsonHeaders, body: JSON.stringify(input) },
      decodeCard,
      'SAVE_ERROR',
    )
  }).pipe(
    Effect.timeout(Duration.seconds(30)),
    Effect.catchTag('TimeoutException', () =>
      Effect.fail(mkFeedError('Save timed out', 'TIMEOUT_ERROR')),
    ),
  )

export type CardPatch = Partial<{
  title: string
  content: string
  tags: readonly string[]
  archived: boolean
  trashed: boolean
}>

export const patchCard = (
  id: string,
  patch: CardPatch,
): Effect.Effect<Card, FeedError, ApiClient> =>
  request(
    `/cards/${id}`,
    { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify(patch) },
    decodeCard,
    'UPDATE_ERROR',
  ).pipe(Effect.timeout(Duration.seconds(15)), Effect.orDie)

export const deleteCard = (id: string): Effect.Effect<void, FeedError, ApiClient> =>
  request(`/cards/${id}`, { method: 'DELETE', headers: jsonHeaders }, () => undefined, 'DELETE_ERROR').pipe(
    Effect.timeout(Duration.seconds(15)),
    Effect.orDie,
  )

// -----------------------------------------------------------------------------
// Runtime boundary for XState actors
// -----------------------------------------------------------------------------

export const runApi = <A>(effect: Effect.Effect<A, FeedError, ApiClient>): Promise<A> =>
  Effect.runPromise(Effect.provide(effect, ApiClientLive))
