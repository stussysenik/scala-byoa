import styled from 'styled-components'
import type { GroupedCards } from '../domain/shared'
import { CardPreview } from './CardPreview'

const Masonry = styled.div`
  columns: 5 230px;
  column-gap: 16px;
`

const LoadMore = styled.button`
  border: 1px solid #111111;
  background: transparent;
  color: #111111;
  border-radius: 4px;
  transition:
    background 120ms ease,
    color 120ms ease;

  &:hover:not(:disabled) {
    background: #111111;
    color: #ffffff;
  }
`

export function FeedGrid({
  grouping,
  hasMore,
  loadingMore,
  onOpen,
  onTagClick,
  onLoadMore,
}: {
  grouping: GroupedCards
  hasMore: boolean
  loadingMore: boolean
  onOpen: (id: string) => void
  onTagClick: (tag: string) => void
  onLoadMore: () => void
}) {
  const { visualCards, nonVisualCards } = grouping
  return (
    <div className="ph4 pb5 max-w-[1480px] mx-auto">
      {visualCards.items.length > 0 && (
        <h2 className="mono-meta fw5 mb3 text-muted">{visualCards.label}</h2>
      )}
      <Masonry>
        {visualCards.items.map((card) => (
          <CardPreview key={card.id} card={card} onOpen={onOpen} onTagClick={onTagClick} />
        ))}
      </Masonry>

      {nonVisualCards.items.length > 0 && (
        <section className="mt4">
          <h2 className="mono-meta fw5 mb3 text-muted">{nonVisualCards.label}</h2>
          <Masonry>
            {nonVisualCards.items.map((card) => (
              <CardPreview key={card.id} card={card} onOpen={onOpen} onTagClick={onTagClick} />
            ))}
          </Masonry>
        </section>
      )}

      {hasMore && (
        <div className="tc mt4">
          <LoadMore
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="dib ph4 pv2 mono-meta fw5 cursor-pointer disabled:opacity-50"
          >
            {loadingMore ? 'Loading…' : 'Load more'}
          </LoadMore>
        </div>
      )}
    </div>
  )
}
