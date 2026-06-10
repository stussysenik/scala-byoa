import styled, { keyframes } from 'styled-components'
import type { Card } from '../domain/card'
import { computePreviewInfo, type PreviewInfo } from '../domain/shared'
import { TagPill } from './TagPill'

// -----------------------------------------------------------------------------
// Styled shells — flat, hairline-bordered; hover = border darkens to ink
// -----------------------------------------------------------------------------

const Shell = styled.article`
  position: relative;
  background: #ffffff;
  border: 1px solid #e2e2e2;
  border-radius: 5px;
  overflow: hidden;
  break-inside: avoid;
  cursor: pointer;
  transition: border-color 120ms ease;

  &:hover {
    border-color: #111111;
  }
`

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
`

const LoadingBlock = styled.div`
  aspect-ratio: 4 / 3;
  background: linear-gradient(135deg, #f0f0f0, #e6e6e6);
  animation: ${pulse} 1.6s ease-in-out infinite;
`

const Img = styled.img`
  width: 100%;
  display: block;
  background: #f0f0f0;
`

const Clamp = styled.p<{ $lines: number }>`
  display: -webkit-box;
  -webkit-line-clamp: ${(p) => p.$lines};
  -webkit-box-orient: vertical;
  overflow: hidden;
`

const DurationChip = styled.span`
  position: absolute;
  right: 8px;
  top: 8px;
  background: rgba(17, 17, 17, 0.85);
  color: #ffffff;
  padding: 2px 6px;
  border-radius: 3px;
`

// -----------------------------------------------------------------------------
// Pure helpers (presentation only)
// -----------------------------------------------------------------------------

function domainOf(url: string | null): string | null {
  if (!url) return null
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

function addedOn(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function Visual({ card, preview }: { card: Card; preview: PreviewInfo }) {
  switch (preview._tag) {
    case 'HasPreview':
      return preview.url === '__note_content__' ? null : (
        <Img src={preview.url} alt={card.title ?? ''} loading="lazy" />
      )
    case 'HasMultiplePreviews':
      return <Img src={preview.urls[0]} alt={card.title ?? ''} loading="lazy" />
    case 'PreviewLoading':
      return (
        <LoadingBlock className="flex-center">
          <span className="mono-meta fw5 text-muted">
            {preview.enrichmentStage ?? 'enriching'}…
          </span>
        </LoadingBlock>
      )
    case 'PreviewFailed':
    case 'NoPreview':
      return null
  }
}

/** Card-type-specific meta row — the data is already in `metadata`. */
function TypeMeta({ card }: { card: Card }) {
  const m = card.metadata
  switch (card.type) {
    case 'social': {
      const e = m.engagement
      if (!e && !m.authorHandle) return null
      return (
        <div className="mt1 flex items-center gap-3 mono-meta text-muted">
          {m.authorHandle && <span>{m.authorHandle}</span>}
          {e?.likes != null && <span>♥ {e.likes}</span>}
          {e?.retweets != null && <span>↻ {e.retweets}</span>}
          {e?.views != null && <span>▶ {e.views}</span>}
          {e?.comments != null && <span>✎ {e.comments}</span>}
        </div>
      )
    }
    case 'product':
      return m.price ? <div className="mt1 mono-meta fw7 text-ink">{m.price}</div> : null
    case 'book':
      return m.author ? <div className="mt1 mono-meta text-muted">{m.author}</div> : null
    case 'article':
      return m.readingTime ? (
        <div className="mt1 mono-meta text-muted">{m.readingTime} min read</div>
      ) : null
    default:
      return null
  }
}

// -----------------------------------------------------------------------------
// Component — a dumb projection of one Card
// -----------------------------------------------------------------------------

export function CardPreview({
  card,
  onOpen,
  onTagClick,
}: {
  card: Card
  onOpen: (id: string) => void
  onTagClick?: (tag: string) => void
}) {
  const preview = computePreviewInfo(card)
  const isNote = card.type === 'note'
  const domain = domainOf(card.url)
  const processing = preview._tag === 'PreviewLoading'

  return (
    <Shell className="mb3" onClick={() => onOpen(card.id)}>
      <Visual card={card} preview={preview} />
      {card.type === 'video' && card.metadata.duration && (
        <DurationChip className="mono-meta fw5">{card.metadata.duration}</DurationChip>
      )}
      <div className="pa3">
        {isNote ? (
          <>
            {card.title && <h3 className="ma0 mb2 f6 fw6 text-ink">{card.title}</h3>}
            {card.content && (
              <Clamp $lines={7} className="ma0 f6 font-serif lh-relaxed text-ink">
                {card.content}
              </Clamp>
            )}
          </>
        ) : (
          <>
            {card.title && <h3 className="ma0 mb1 f6 fw6 lh-snug text-ink">{card.title}</h3>}
            {card.metadata.summary && (
              <Clamp $lines={2} className="ma0 mb1 f7 text-muted">
                {card.metadata.summary}
              </Clamp>
            )}
          </>
        )}

        <TypeMeta card={card} />

        {card.tags.length > 0 && (
          <div className="mt2 flex flex-wrap">
            {card.tags.slice(0, 4).map((t) => (
              <TagPill key={t} tag={t} onClick={onTagClick} />
            ))}
          </div>
        )}

        <div className="mt2 flex items-center justify-between mono-meta text-muted">
          <span>{processing ? 'enriching…' : addedOn(card.createdAt)}</span>
          {domain && <span className="truncate ml2 normal-case">{domain}</span>}
        </div>
      </div>
    </Shell>
  )
}
