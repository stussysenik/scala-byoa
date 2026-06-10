import styled, { keyframes } from 'styled-components'
import type { Card } from '../domain/card'
import { computePreviewInfo, type PreviewInfo } from '../domain/shared'
import { TagPill } from './TagPill'

// -----------------------------------------------------------------------------
// Styled shells — variants, hover physics
// -----------------------------------------------------------------------------

const Shell = styled.article<{ $note: boolean }>`
  background: ${(p) => (p.$note ? '#FFF7E8' : '#FFFFFF')};
  border-radius: 14px;
  overflow: hidden;
  break-inside: avoid;
  cursor: pointer;
  transition:
    transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow 180ms ease;
  box-shadow:
    0 1px 2px rgba(26, 26, 26, 0.06),
    0 8px 24px -12px rgba(26, 26, 26, 0.18);

  &:hover {
    transform: translateY(-3px);
    box-shadow:
      0 2px 4px rgba(26, 26, 26, 0.08),
      0 16px 36px -12px rgba(26, 26, 26, 0.26);
  }
`

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
`

const LoadingBlock = styled.div`
  aspect-ratio: 4 / 3;
  background: linear-gradient(135deg, #efece6, #e3ded4);
  animation: ${pulse} 1.6s ease-in-out infinite;
`

const Img = styled.img`
  width: 100%;
  display: block;
  background: #efece6;
`

const Clamp = styled.p<{ $lines: number }>`
  display: -webkit-box;
  -webkit-line-clamp: ${(p) => p.$lines};
  -webkit-box-orient: vertical;
  overflow: hidden;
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
  return `Added ${new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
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
          <span className="f7 fw5 ttu" style={{ color: '#6B6862' }}>
            {preview.enrichmentStage ?? 'enriching'}…
          </span>
        </LoadingBlock>
      )
    case 'PreviewFailed':
    case 'NoPreview':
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

  return (
    <Shell $note={isNote} className="mb3" onClick={() => onOpen(card.id)}>
      <Visual card={card} preview={preview} />
      <div className="pa3">
        {isNote ? (
          <>
            {card.title && <h3 className="ma0 mb2 f5 fw7 font-serif">{card.title}</h3>}
            {card.content && (
              <Clamp $lines={7} className="ma0 f6 font-serif lh-relaxed" style={{ color: '#3D3A34' }}>
                {card.content}
              </Clamp>
            )}
          </>
        ) : (
          <>
            {card.title && <h3 className="ma0 mb1 f6 fw6 lh-snug">{card.title}</h3>}
            {card.metadata.summary && (
              <Clamp $lines={2} className="ma0 mb1 f7" style={{ color: '#6B6862' }}>
                {card.metadata.summary}
              </Clamp>
            )}
          </>
        )}

        {card.tags.length > 0 && (
          <div className="mt2 flex flex-wrap">
            {card.tags.slice(0, 4).map((t) => (
              <TagPill key={t} tag={t} onClick={onTagClick} />
            ))}
          </div>
        )}

        <div className="mt2 flex items-center justify-between f7" style={{ color: '#A6A29A' }}>
          <span>{addedOn(card.createdAt)}</span>
          {domain && <span className="truncate ml2">{domain}</span>}
        </div>
      </div>
    </Shell>
  )
}
