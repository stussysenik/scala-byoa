// =============================================================================
// The Central Decision Machine.
//
// Single source of truth for the whole app lifecycle: loading, empty, error,
// browsing, card detail, add-card flow, search, mode switching, pagination.
//
// - Backend provides facts through invoked Effect actors (src/effects).
// - Domain rules (grouping, validation) come from the shared Scala module.
// - React renders snapshots — components contain zero business logic.
// =============================================================================

import { assign, fromPromise, setup } from 'xstate'
import type { Card, CardMode, FeedError, SaveCardInput } from '../domain/card'
import { mkFeedError } from '../domain/card'
import type { GroupedCards } from '../domain/shared'
import { partitionByPreview } from '../domain/shared'
import {
  deleteCard,
  fetchFeedCards,
  patchCard,
  runApi,
  saveCard,
  type CardPatch,
  type PaginatedCards,
} from '../effects/cards'

// -----------------------------------------------------------------------------
// Context & events
// -----------------------------------------------------------------------------

export interface FeedContext {
  readonly cards: readonly Card[]
  readonly cardMode: CardMode
  readonly searchQuery: string
  readonly page: number
  readonly pageSize: number
  readonly total: number
  readonly hasMore: boolean
  readonly activeCardId: string | null
  readonly grouping: GroupedCards
  readonly error: FeedError | null
  readonly saveError: FeedError | null
}

export type FeedEvent =
  | { type: 'FETCH' }
  | { type: 'RETRY' }
  | { type: 'NEXT_PAGE' }
  | { type: 'SEARCH'; query: string }
  | { type: 'CHANGE_MODE'; mode: CardMode }
  | { type: 'OPEN_CARD'; cardId: string }
  | { type: 'CLOSE_CARD' }
  | { type: 'OPEN_ADD' }
  | { type: 'CLOSE_ADD' }
  | { type: 'SUBMIT_SAVE'; input: SaveCardInput }
  | { type: 'EDIT_CARD'; cardId: string; patch: CardPatch }
  | { type: 'ARCHIVE_CARD'; cardId: string }
  | { type: 'RESTORE_CARD'; cardId: string }
  | { type: 'TRASH_CARD'; cardId: string }

const emptyGrouping = partitionByPreview([])

function initialContext(): FeedContext {
  return {
    cards: [],
    cardMode: 'DEFAULT',
    searchQuery: '',
    page: 1,
    pageSize: 24,
    total: 0,
    hasMore: false,
    activeCardId: null,
    grouping: emptyGrouping,
    error: null,
    saveError: null,
  }
}

// -----------------------------------------------------------------------------
// Machine
// -----------------------------------------------------------------------------

export const feedMachine = setup({
  types: {
    context: {} as FeedContext,
    events: {} as FeedEvent,
  },

  guards: {
    hasCards: ({ context }) => context.cards.length > 0,
    hasMorePages: ({ context }) => context.hasMore,
  },

  actors: {
    fetchCards: fromPromise(
      ({ input }: { input: { page: number; pageSize: number; mode: CardMode; query: string } }) =>
        runApi(fetchFeedCards(input.page, input.pageSize, input.mode, input.query)),
    ),
    saveCard: fromPromise(({ input }: { input: SaveCardInput }) => runApi(saveCard(input))),
    // Fire-and-forget mutations: context updates optimistically; a later
    // refetch re-syncs if the server disagrees.
    patchCard: fromPromise(({ input }: { input: { id: string; patch: CardPatch } }) =>
      runApi(patchCard(input.id, input.patch)),
    ),
    deleteCard: fromPromise(({ input }: { input: { id: string } }) => runApi(deleteCard(input.id))),
  },

  actions: {
    assignFetched: assign(({ context, event }) => {
      const output = (event as unknown as { output: PaginatedCards }).output
      const cards =
        output.page > 1 ? [...context.cards, ...output.cards] : [...output.cards]
      return {
        cards,
        page: output.page,
        pageSize: output.pageSize,
        total: output.total,
        hasMore: output.page * output.pageSize < output.total,
        grouping: partitionByPreview(cards),
        error: null,
      }
    }),

    assignError: assign({
      error: ({ event }) => {
        const err = (event as unknown as { error: unknown }).error
        return err && typeof err === 'object' && '_tag' in err
          ? (err as FeedError)
          : mkFeedError(err instanceof Error ? err.message : 'Something went wrong')
      },
    }),

    prependSaved: assign(({ context, event }) => {
      const card = (event as unknown as { output: Card }).output
      const cards = [card, ...context.cards]
      return { cards, total: context.total + 1, grouping: partitionByPreview(cards), saveError: null }
    }),

    assignSaveError: assign({
      saveError: ({ event }) => {
        const err = (event as unknown as { error: unknown }).error
        return err && typeof err === 'object' && '_tag' in err
          ? (err as FeedError)
          : mkFeedError(err instanceof Error ? err.message : 'Save failed')
      },
    }),
    clearSaveError: assign({ saveError: null }),

    applyPatchOptimistically: assign(({ context, event }) => {
      if (event.type !== 'EDIT_CARD') return {}
      const cards = context.cards.map((c) =>
        c.id === event.cardId
          ? {
              ...c,
              title: event.patch.title !== undefined ? event.patch.title : c.title,
              content: event.patch.content !== undefined ? event.patch.content : c.content,
              tags: event.patch.tags !== undefined ? event.patch.tags : c.tags,
            }
          : c,
      )
      return { cards, grouping: partitionByPreview(cards) }
    }),

    // Archive/trash/restore all remove the card from the CURRENT mode's list.
    removeFromList: assign(({ context, event }) => {
      const id = (event as { cardId?: string }).cardId
      if (!id) return {}
      const cards = context.cards.filter((c) => c.id !== id)
      return {
        cards,
        total: Math.max(0, context.total - 1),
        grouping: partitionByPreview(cards),
        activeCardId: context.activeCardId === id ? null : context.activeCardId,
      }
    }),

    setActiveCard: assign({
      activeCardId: ({ event }) => (event.type === 'OPEN_CARD' ? event.cardId : null),
    }),
    clearActiveCard: assign({ activeCardId: null }),

    setSearch: assign(({ event }) =>
      event.type === 'SEARCH' ? { searchQuery: event.query, page: 1 } : {},
    ),
    setMode: assign(({ event }) =>
      event.type === 'CHANGE_MODE'
        ? { cardMode: event.mode, searchQuery: '', page: 1, cards: [] as readonly Card[] }
        : {},
    ),
    resetPage: assign({ page: 1 }),
    incrementPage: assign({ page: ({ context }) => context.page + 1 }),
  },
}).createMachine({
  id: 'feed',
  context: initialContext(),
  initial: 'loading',

  // Reload triggers are global: search and mode switches restart the lifecycle.
  on: {
    SEARCH: { target: '.loading', actions: 'setSearch' },
    CHANGE_MODE: { target: '.loading', actions: 'setMode' },
    FETCH: { target: '.loading', actions: 'resetPage' },
  },

  states: {
    loading: {
      invoke: {
        src: 'fetchCards',
        input: ({ context }) => ({
          page: context.page,
          pageSize: context.pageSize,
          mode: context.cardMode,
          query: context.searchQuery,
        }),
        onDone: { target: 'checking', actions: 'assignFetched' },
        onError: { target: 'failure', actions: 'assignError' },
      },
    },

    checking: {
      always: [{ guard: 'hasCards', target: 'success' }, { target: 'empty' }],
    },

    empty: {
      on: {
        OPEN_ADD: { target: 'adding' },
      },
    },

    success: {
      initial: 'browsing',
      on: {
        OPEN_ADD: { target: 'adding' },
        EDIT_CARD: {
          actions: [
            'applyPatchOptimistically',
            ({ event, self }) => {
              void self // mutation actor spawned below via raise-less invoke pattern
              void runApi(patchCard(event.cardId, event.patch)).catch(() => {})
            },
          ],
        },
        ARCHIVE_CARD: {
          actions: [
            'removeFromList',
            ({ event }) => void runApi(patchCard(event.cardId, { archived: true })).catch(() => {}),
          ],
        },
        RESTORE_CARD: {
          actions: [
            'removeFromList',
            ({ event }) =>
              void runApi(patchCard(event.cardId, { archived: false, trashed: false })).catch(() => {}),
          ],
        },
        TRASH_CARD: {
          actions: [
            'removeFromList',
            ({ event }) => void runApi(deleteCard(event.cardId)).catch(() => {}),
          ],
        },
      },
      states: {
        browsing: {
          on: {
            OPEN_CARD: { target: 'cardOpen', actions: 'setActiveCard' },
            NEXT_PAGE: {
              target: '#feed.paginating',
              guard: 'hasMorePages',
              actions: 'incrementPage',
            },
          },
        },
        cardOpen: {
          on: {
            CLOSE_CARD: { target: 'browsing', actions: 'clearActiveCard' },
            OPEN_CARD: { target: 'cardOpen', actions: 'setActiveCard', reenter: true },
          },
        },
      },
    },

    // Appending a page keeps existing cards on screen (grid stays visible).
    paginating: {
      invoke: {
        src: 'fetchCards',
        input: ({ context }) => ({
          page: context.page,
          pageSize: context.pageSize,
          mode: context.cardMode,
          query: context.searchQuery,
        }),
        onDone: { target: 'success', actions: 'assignFetched' },
        onError: { target: 'failure', actions: 'assignError' },
      },
    },

    adding: {
      initial: 'form',
      on: {
        CLOSE_ADD: { target: 'checking', actions: 'clearSaveError' },
      },
      states: {
        form: {
          on: {
            SUBMIT_SAVE: { target: 'saving' },
          },
        },
        saving: {
          invoke: {
            src: 'saveCard',
            input: ({ event }) => {
              if (event.type !== 'SUBMIT_SAVE') throw new Error('unreachable')
              return event.input
            },
            onDone: { target: '#feed.checking', actions: 'prependSaved' },
            onError: { target: 'form', actions: 'assignSaveError' },
          },
        },
      },
    },

    failure: {
      on: {
        RETRY: { target: 'loading' },
      },
    },
  },
})

// -----------------------------------------------------------------------------
// Pure selectors — derived views over the snapshot, for components
// -----------------------------------------------------------------------------

export function getActiveCard(context: FeedContext): Card | null {
  if (!context.activeCardId) return null
  return context.cards.find((c) => c.id === context.activeCardId) ?? null
}
