import styled from 'styled-components'
import type { GroupedCards } from '../domain/shared'
import { CardPreview } from './CardPreview'

const Masonry = styled.div`
  columns: 5 230px;
  column-gap: 16px;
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
      <Masonry>
        {visualCards.items.map((card) => (
          <CardPreview key={card.id} card={card} onOpen={onOpen} onTagClick={onTagClick} />
        ))}
      </Masonry>

      {nonVisualCards.items.length > 0 && (
        <section className="mt4">
          <h2 className="f7 fw6 ttu mb3" style={{ color: '#A6A29A', letterSpacing: '0.08em' }}>
            {nonVisualCards.label}
          </h2>
          <Masonry>
            {nonVisualCards.items.map((card) => (
              <CardPreview key={card.id} card={card} onOpen={onOpen} onTagClick={onTagClick} />
            ))}
          </Masonry>
        </section>
      )}

      {hasMore && (
        <div className="tc mt4">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="dib bn br-100 ph4 pv2 f6 fw5 cursor-pointer bg-white card-shadow hover:bg-[#FFF1EC] disabled:opacity-50"
          >
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}
