import styled, { keyframes } from 'styled-components'
import type { FeedError } from '../domain/card'

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`

const Skeleton = styled.div<{ $h: number }>`
  height: ${(p) => p.$h}px;
  border-radius: 5px;
  border: 1px solid #e2e2e2;
  background: linear-gradient(135deg, #f0f0f0, #e8e8e8);
  animation: ${pulse} 1.6s ease-in-out infinite;
  break-inside: avoid;
  margin-bottom: 16px;
`

const Masonry = styled.div`
  columns: 5 230px;
  column-gap: 16px;
`

const HEIGHTS = [260, 180, 320, 220, 280, 160, 300, 240, 200, 340, 190, 270]

export function LoadingGrid() {
  return (
    <div className="ph4 max-w-[1480px] mx-auto">
      <Masonry>
        {HEIGHTS.map((h, i) => (
          <Skeleton key={i} $h={h} />
        ))}
      </Masonry>
    </div>
  )
}

const AccentButton = styled.button`
  border: none;
  background: #0044ff;
  color: #ffffff;
  border-radius: 4px;
  transition: background 120ms ease;

  &:hover {
    background: #0033cc;
  }
`

const GhostButton = styled.button`
  border: 1px solid #111111;
  background: transparent;
  color: #111111;
  border-radius: 4px;
  transition:
    background 120ms ease,
    color 120ms ease;

  &:hover {
    background: #111111;
    color: #ffffff;
  }
`

export function EmptyState({ searching, onAdd }: { searching: boolean; onAdd: () => void }) {
  return (
    <div className="tc pv5 ph4">
      <p className="f3 fw6 ma0 mb2 text-ink">
        {searching ? 'Nothing matches.' : 'Nothing saved yet.'}
      </p>
      <p className="f6 ma0 mb4 text-muted">
        {searching
          ? 'Try a different word — search covers titles, notes, tags and URLs.'
          : 'Save a link or write a note. No folders. No friction.'}
      </p>
      {!searching && (
        <AccentButton type="button" onClick={onAdd} className="ph4 pv3 mono-meta fw5 cursor-pointer">
          + Save your first thing
        </AccentButton>
      )}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: FeedError | null; onRetry: () => void }) {
  return (
    <div className="tc pv5 ph4">
      <p className="f3 fw6 ma0 mb2 text-ink">Something broke.</p>
      <p className="f6 ma0 mb4 text-muted">
        {error?.message ?? 'The library could not be reached.'}
      </p>
      <GhostButton type="button" onClick={onRetry} className="ph4 pv2 mono-meta fw5 cursor-pointer">
        Retry
      </GhostButton>
    </div>
  )
}

const FabButton = styled.button`
  position: fixed;
  right: 28px;
  bottom: 28px;
  width: 52px;
  height: 52px;
  border: none;
  border-radius: 5px;
  background: #0044ff;
  color: white;
  font-size: 26px;
  line-height: 1;
  cursor: pointer;
  z-index: 30;
  transition: background 120ms ease;

  &:hover {
    background: #0033cc;
  }
`

export function Fab({ onClick }: { onClick: () => void }) {
  return (
    <FabButton type="button" aria-label="Add card" onClick={onClick}>
      +
    </FabButton>
  )
}
