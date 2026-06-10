import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import type { CardMode } from '../domain/card'

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(247, 246, 243, 0.88);
  backdrop-filter: blur(12px);
`

const Search = styled.input`
  border: none;
  outline: none;
  background: transparent;
  font-family: 'Libre Baskerville', Georgia, serif;
  font-size: 17px;
  color: #1a1a1a;
  width: 100%;
  &::placeholder {
    color: #b3afa6;
    font-style: italic;
  }
`

const MODES: ReadonlyArray<{ key: CardMode; label: string }> = [
  { key: 'DEFAULT', label: 'Everything' },
  { key: 'ARCHIVE', label: 'Archive' },
  { key: 'TRASH', label: 'Trash' },
]

export function TopBar({
  mode,
  query,
  onSearch,
  onChangeMode,
}: {
  mode: CardMode
  query: string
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
        <a href="/" className="f3 fw7 font-serif no-underline" style={{ color: '#1A1A1A' }}>
          byoa<span style={{ color: '#FF6B4A' }}>.</span>
        </a>

        <div className="flex-1 max-w-[560px]">
          <Search
            type="search"
            value={value}
            placeholder="Search your creative library…"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
        </div>

        <nav className="flex items-center gap-3 ml-auto">
          {MODES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeMode(key)}
              className="bn bg-transparent f7 fw6 ttu cursor-pointer pv1"
              style={{
                color: mode === key ? '#1A1A1A' : '#A6A29A',
                letterSpacing: '0.08em',
                borderBottom: mode === key ? '2px solid #FF6B4A' : '2px solid transparent',
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
    </Bar>
  )
}
