import styled, { keyframes } from 'styled-components'
import type { FeedError } from '../domain/card'

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`

const Skeleton = styled.div<{ $h: number }>`
  height: ${(p) => p.$h}px;
  border-radius: 14px;
  background: linear-gradient(135deg, #efece6, #e7e2d8);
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

export function EmptyState({ searching, onAdd }: { searching: boolean; onAdd: () => void }) {
  return (
    <div className="tc pv5 ph4">
      <p className="f2 font-serif ma0 mb2" style={{ color: '#1A1A1A' }}>
        {searching ? 'Nothing matches.' : 'Your mind is empty.'}
      </p>
      <p className="f5 ma0 mb4" style={{ color: '#6B6862' }}>
        {searching
          ? 'Try a different word — search covers titles, notes, tags and URLs.'
          : 'Save a link or write a note. No folders. No friction.'}
      </p>
      {!searching && (
        <button
          type="button"
          onClick={onAdd}
          className="bn br-100 ph4 pv3 f5 fw6 cursor-pointer text-white card-shadow"
          style={{ background: '#FF6B4A' }}
        >
          + Save your first thing
        </button>
      )}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: FeedError | null; onRetry: () => void }) {
  return (
    <div className="tc pv5 ph4">
      <p className="f2 font-serif ma0 mb2">Something broke.</p>
      <p className="f6 ma0 mb4" style={{ color: '#6B6862' }}>
        {error?.message ?? 'The library could not be reached.'}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="bn br-100 ph4 pv2 f6 fw6 cursor-pointer bg-white card-shadow"
      >
        Retry
      </button>
    </div>
  )
}

const FabButton = styled.button`
  position: fixed;
  right: 28px;
  bottom: 28px;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: 50%;
  background: #ff6b4a;
  color: white;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
  z-index: 30;
  box-shadow: 0 8px 24px -6px rgba(255, 107, 74, 0.55);
  transition: transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
  &:hover {
    transform: scale(1.08) rotate(90deg);
  }
`

export function Fab({ onClick }: { onClick: () => void }) {
  return (
    <FabButton type="button" aria-label="Add card" onClick={onClick}>
      +
    </FabButton>
  )
}
