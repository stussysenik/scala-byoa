import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import type { CardMode } from '../domain/card'
import type { ModeCounts } from '../machine/feedMachine'

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(250, 250, 250, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid #e2e2e2;
`

const Search = styled.input`
  border: none;
  outline: none;
  background: transparent;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 13px;
  color: #111111;
  width: 100%;
  &::placeholder {
    color: #888888;
  }
`

const MODES: ReadonlyArray<{ key: CardMode; label: string; countKey: keyof ModeCounts }> = [
  { key: 'DEFAULT', label: 'Everything', countKey: 'everything' },
  { key: 'ARCHIVE', label: 'Archive', countKey: 'archive' },
  { key: 'TRASH', label: 'Trash', countKey: 'trash' },
]

export function TopBar({
  mode,
  query,
  counts,
  onSearch,
  onChangeMode,
}: {
  mode: CardMode
  query: string
  counts: ModeCounts | null
  onSearch: (q: string) => void
  onChangeMode: (m: CardMode) => void
}) {
  const [value, setValue] = useState(query)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Keep the input in sync when the machine clears the query (mode switch).
  useEffect(() => setValue(query), [query])

  const debouncedSearch = (next: string) => {
    setValue(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onSearch(next), 300)
  }

  return (
    <Bar className="ph4 pv3 mb3">
      <div className="max-w-[1480px] mx-auto flex items-center gap-6">
        <a href="/" className="font-mono f5 fw7 ttu no-underline text-ink">
          byoa<span className="text-accent">.</span>
        </a>

        <div className="flex-1 max-w-[560px]">
          <Search
            type="search"
            name="search"
            id="feed-search"
            value={value}
            placeholder="search — titles, notes, tags, urls"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
        </div>

        <nav className="flex items-center gap-4 ml-auto">
          {MODES.map(({ key, label, countKey }) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeMode(key)}
              className="bn bg-transparent mono-meta fw5 cursor-pointer pv1"
              style={{
                color: mode === key ? '#111111' : '#888888',
                borderBottom: mode === key ? '2px solid #0044FF' : '2px solid transparent',
              }}
            >
              {label}
              {counts && <span className="ml1">{counts[countKey]}</span>}
            </button>
          ))}
        </nav>
      </div>
    </Bar>
  )
}
