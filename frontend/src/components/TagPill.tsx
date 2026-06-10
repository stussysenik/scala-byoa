import styled from 'styled-components'

/** Deterministic hue per tag — kept only as a 2px left tick on the chip. */
function hueOf(tag: string): number {
  let h = 0
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) % 360
  return h
}

const Chip = styled.span<{ $hue: number }>`
  border: 1px solid #e2e2e2;
  border-left: 2px solid hsl(${(p) => p.$hue}, 70%, 45%);
  border-radius: 3px;
  color: #111111;
  background: transparent;
  transition: border-color 120ms ease;

  &:hover {
    border-color: #111111;
  }
`

export function TagPill({ tag, onClick }: { tag: string; onClick?: (tag: string) => void }) {
  return (
    <Chip
      $hue={hueOf(tag)}
      className="dib mono-meta fw5 ph2 pv1 mr1 mb1 cursor-pointer select-none"
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(tag)
      }}
    >
      {tag}
    </Chip>
  )
}
