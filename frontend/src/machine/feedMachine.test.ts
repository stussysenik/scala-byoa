// =============================================================================
// feedMachine tests — the machine is pure: every network actor is replaced
// via .provide, so these exercise real transitions against the real shared
// Scala domain (partitioning runs through the Scala.js module).
// =============================================================================

import { describe, expect, it } from 'vitest'
import { createActor, fromCallback, fromPromise, waitFor } from 'xstate'
import type { Card } from '../domain/card'
import { mkFeedError } from '../domain/card'
import type { ModeCounts, PaginatedCards } from '../effects/cards'
import { feedMachine, type FeedEvent } from './feedMachine'

const COUNTS: ModeCounts = { everything: 2, archive: 1, trash: 0 }

let seq = 0
function card(overrides: Partial<Card> = {}): Card {
  seq += 1
  return {
    id: `card-${seq}`,
    userId: 'demo',
    type: 'article',
    title: `Card ${seq}`,
    content: null,
    url: 'https://example.org/x',
    imageUrl: 'https://example.org/x.jpg',
    metadata: {},
    tags: [],
    createdAt: '2026-06-11T00:00:00Z',
    updatedAt: '2026-06-11T00:00:00Z',
    deletedAt: null,
    archivedAt: null,
    ...overrides,
  }
}

function page(cards: Card[], extra: Partial<PaginatedCards> = {}): PaginatedCards {
  return { cards, total: cards.length, page: 1, pageSize: 24, counts: COUNTS, ...extra }
}

const noPolling = fromCallback<FeedEvent, { ids: string[] }>(() => {})

/** Machine with stubbed network. `fetch` is called per fetchCards invocation. */
function machineWith(
  fetch: (input: { page: number; mode: string; query: string }) => Promise<PaginatedCards>,
  save?: (input: unknown) => Promise<Card>,
) {
  return feedMachine.provide({
    actors: {
      fetchCards: fromPromise(({ input }) => fetch(input)),
      saveCard: fromPromise(({ input }) =>
        save ? save(input) : Promise.reject(new Error('saveCard not stubbed')),
      ),
      pollProcessing: noPolling,
    },
  })
}

describe('load', () => {
  it('reaches success and partitions cards when the fetch returns data', async () => {
    const cards = [card(), card({ imageUrl: null, url: 'https://a.b', metadata: {} })]
    const actor = createActor(machineWith(async () => page(cards))).start()

    const snap = await waitFor(actor, (s) => s.matches('success'))
    expect(snap.context.cards).toHaveLength(2)
    expect(snap.context.counts).toEqual(COUNTS)
    // Real Scala.js partitioning: image card is visual, bare link is not.
    expect(snap.context.grouping.visualCards.items).toHaveLength(1)
    expect(snap.context.grouping.nonVisualCards.items).toHaveLength(1)
  })

  it('reaches empty when the fetch returns nothing', async () => {
    const actor = createActor(machineWith(async () => page([]))).start()
    await waitFor(actor, (s) => s.matches('empty'))
  })

  it('fails on fetch error and recovers via RETRY', async () => {
    let calls = 0
    const actor = createActor(
      machineWith(async () => {
        calls += 1
        if (calls === 1) throw mkFeedError('boom', 'FETCH_ERROR')
        return page([card()])
      }),
    ).start()

    const failed = await waitFor(actor, (s) => s.matches('failure'))
    expect(failed.context.error?.message).toBe('boom')

    actor.send({ type: 'RETRY' })
    await waitFor(actor, (s) => s.matches('success'))
  })
})

describe('search and mode', () => {
  it('SEARCH reloads with the query and resets the page', async () => {
    const seen: Array<{ page: number; query: string }> = []
    const actor = createActor(
      machineWith(async (input) => {
        seen.push({ page: input.page, query: input.query })
        return page([card()])
      }),
    ).start()
    await waitFor(actor, (s) => s.matches('success'))

    actor.send({ type: 'SEARCH', query: 'brutalism' })
    const snap = await waitFor(actor, (s) => s.matches('success') && seen.length === 2)
    expect(seen[1]).toEqual({ page: 1, query: 'brutalism' })
    expect(snap.context.searchQuery).toBe('brutalism')
  })

  it('CHANGE_MODE clears the query and reloads in the new mode', async () => {
    const seen: string[] = []
    const actor = createActor(
      machineWith(async (input) => {
        seen.push(input.mode)
        return page([card()])
      }),
    ).start()
    await waitFor(actor, (s) => s.matches('success'))

    actor.send({ type: 'SEARCH', query: 'x' })
    await waitFor(actor, (s) => s.matches('success') && seen.length === 2)
    actor.send({ type: 'CHANGE_MODE', mode: 'ARCHIVE' })
    const snap = await waitFor(actor, (s) => s.matches('success') && seen.length === 3)

    expect(seen[2]).toBe('ARCHIVE')
    expect(snap.context.cardMode).toBe('ARCHIVE')
    expect(snap.context.searchQuery).toBe('')
  })
})

describe('saving', () => {
  it('SUBMIT_SAVE prepends the saved card and returns to success', async () => {
    const saved = card({ title: 'Fresh', metadata: { processing: true } })
    const actor = createActor(
      machineWith(
        async () => page([card()]),
        async () => saved,
      ),
    ).start()
    await waitFor(actor, (s) => s.matches('success'))

    actor.send({ type: 'OPEN_ADD' })
    actor.send({ type: 'SUBMIT_SAVE', input: { url: 'https://x.y' } })
    const snap = await waitFor(actor, (s) => s.matches('success'))

    expect(snap.context.cards[0]).toEqual(saved)
    expect(snap.context.total).toBe(2)
    // Processing card stays in the visual group (PreviewLoading), per domain.
    expect(snap.context.grouping.visualCards.items[0]?.id).toBe(saved.id)
  })

  it('a failed save keeps the form open with saveError set', async () => {
    const actor = createActor(
      machineWith(
        async () => page([card()]),
        async () => {
          throw mkFeedError('A URL or note content is required', 'VALIDATION_ERROR')
        },
      ),
    ).start()
    await waitFor(actor, (s) => s.matches('success'))

    actor.send({ type: 'OPEN_ADD' })
    actor.send({ type: 'SUBMIT_SAVE', input: {} })
    const snap = await waitFor(actor, (s) => s.matches({ adding: 'form' }) && s.context.saveError !== null)

    expect(snap.context.saveError?.code).toBe('VALIDATION_ERROR')
  })
})

describe('pagination', () => {
  it('NEXT_PAGE appends the next page to the existing cards', async () => {
    const first = [card(), card()]
    const second = [card()]
    const actor = createActor(
      machineWith(async (input) =>
        input.page === 1
          ? page(first, { total: 3, pageSize: 2 })
          : page(second, { total: 3, pageSize: 2, page: 2 }),
      ),
    ).start()

    let snap = await waitFor(actor, (s) => s.matches('success'))
    expect(snap.context.hasMore).toBe(true)

    actor.send({ type: 'NEXT_PAGE' })
    snap = await waitFor(actor, (s) => s.matches('success') && s.context.cards.length === 3)
    expect(snap.context.cards.map((c) => c.id)).toEqual([...first, ...second].map((c) => c.id))
    expect(snap.context.hasMore).toBe(false)
  })
})

describe('async enrichment', () => {
  it('CARD_REFRESHED swaps the settled card in place and re-partitions', async () => {
    const pending = card({ imageUrl: null, metadata: { processing: true } })
    const actor = createActor(machineWith(async () => page([pending]))).start()
    await waitFor(actor, (s) => s.matches('success'))

    const settled: Card = { ...pending, imageUrl: 'https://img.example/x.jpg', metadata: {} }
    actor.send({ type: 'CARD_REFRESHED', card: settled })

    const snap = actor.getSnapshot()
    expect(snap.context.cards[0]?.imageUrl).toBe('https://img.example/x.jpg')
    expect(snap.context.cards[0]?.metadata.processing).toBeUndefined()
    expect(snap.context.grouping.visualCards.items[0]?.id).toBe(pending.id)
  })

  it('removed cards (archive/trash) leave the list and the active selection', async () => {
    const a = card()
    const b = card()
    const actor = createActor(machineWith(async () => page([a, b]))).start()
    await waitFor(actor, (s) => s.matches('success'))

    actor.send({ type: 'OPEN_CARD', cardId: a.id })
    actor.send({ type: 'ARCHIVE_CARD', cardId: a.id })

    const snap = actor.getSnapshot()
    expect(snap.context.cards.map((c) => c.id)).toEqual([b.id])
    expect(snap.context.activeCardId).toBeNull()
    // Counts move between modes without waiting for a refetch.
    expect(snap.context.counts).toEqual({ everything: 1, archive: 2, trash: 0 })

    actor.send({ type: 'TRASH_CARD', cardId: b.id })
    expect(actor.getSnapshot().context.counts).toEqual({ everything: 0, archive: 2, trash: 1 })
  })
})
