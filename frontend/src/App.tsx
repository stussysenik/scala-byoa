// =============================================================================
// App — a pure projection of the feed machine's snapshot.
//
// No fetches, no business rules, no derived flags computed ad-hoc: every
// branch below reads machine state, every interaction dispatches an intent.
// =============================================================================

import { useMachine } from '@xstate/react'
import { feedMachine, getActiveCard } from './machine/feedMachine'
import { TopBar } from './components/TopBar'
import { FeedGrid } from './components/FeedGrid'
import { CardDetailModal } from './components/CardDetailModal'
import { AddCardModal } from './components/AddCardModal'
import { EmptyState, ErrorState, Fab, LoadingGrid } from './components/States'

export default function App() {
  const [state, send] = useMachine(feedMachine)
  const ctx = state.context

  const initialLoading = state.matches('loading') && ctx.cards.length === 0
  const showGrid = ctx.cards.length > 0 && !state.matches('failure')
  const activeCard = state.matches({ success: 'cardOpen' }) ? getActiveCard(ctx) : null

  return (
    <div className="min-h-screen" style={{ background: '#FAFAFA', color: '#111111' }}>
      <TopBar
        mode={ctx.cardMode}
        query={ctx.searchQuery}
        counts={ctx.counts}
        onSearch={(query) => send({ type: 'SEARCH', query })}
        onChangeMode={(mode) => send({ type: 'CHANGE_MODE', mode })}
      />

      {initialLoading && <LoadingGrid />}

      {state.matches('failure') && (
        <ErrorState error={ctx.error} onRetry={() => send({ type: 'RETRY' })} />
      )}

      {state.matches('empty') && (
        <EmptyState
          searching={ctx.searchQuery.trim() !== ''}
          onAdd={() => send({ type: 'OPEN_ADD' })}
        />
      )}

      {showGrid && (
        <FeedGrid
          grouping={ctx.grouping}
          hasMore={ctx.hasMore}
          loadingMore={state.matches('paginating')}
          onOpen={(cardId) => send({ type: 'OPEN_CARD', cardId })}
          onTagClick={(tag) => send({ type: 'SEARCH', query: tag })}
          onLoadMore={() => send({ type: 'NEXT_PAGE' })}
        />
      )}

      {activeCard && (
        <CardDetailModal
          card={activeCard}
          mode={ctx.cardMode}
          onClose={() => send({ type: 'CLOSE_CARD' })}
          onEdit={(cardId, patch) => send({ type: 'EDIT_CARD', cardId, patch })}
          onArchive={(cardId) => send({ type: 'ARCHIVE_CARD', cardId })}
          onRestore={(cardId) => send({ type: 'RESTORE_CARD', cardId })}
          onTrash={(cardId) => send({ type: 'TRASH_CARD', cardId })}
        />
      )}

      {state.matches('adding') && (
        <AddCardModal
          busy={state.matches({ adding: 'saving' })}
          error={ctx.saveError}
          onClose={() => send({ type: 'CLOSE_ADD' })}
          onSubmit={(input) => send({ type: 'SUBMIT_SAVE', input })}
        />
      )}

      {!state.matches('adding') && !state.matches('failure') && (
        <Fab onClick={() => send({ type: 'OPEN_ADD' })} />
      )}
    </div>
  )
}
