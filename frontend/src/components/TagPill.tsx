import styled from 'styled-components'

/** Deterministic pastel per tag — same tag, same hue, forever. */
function hueOf(tag: string): number {
  let h = 0
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) % 360
  return h
}

const Pill = styled.span<{ $hue: number }>`
  background: hsl(${(p) => p.$hue}, 70%, 93%);
  color: hsl(${(p) => p.$hue}, 45%, 32%);
`

export function TagPill({ tag, onClick }: { tag: string; onClick?: (tag: string) => void }) {
  return (
    <Pill
      $hue={hueOf(tag)}
      className="dib f7 fw5 ph2 pv1 br-100 mr1 mb1 cursor-pointer select-none"
      onClick={() => onClick?.(tag)}
    >
      {tag}
    </Pill>
  )
}
