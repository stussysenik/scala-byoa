import type { ReactNode } from 'react'
import styled from 'styled-components'

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 40;
  background: rgba(26, 26, 26, 0.45);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`

const Panel = styled.div<{ $wide: boolean }>`
  background: #fffdf9;
  border-radius: 18px;
  width: 100%;
  max-width: ${(p) => (p.$wide ? '920px' : '520px')};
  max-height: 86vh;
  overflow-y: auto;
  box-shadow: 0 24px 80px -24px rgba(26, 26, 26, 0.5);
`

export function Modal({
  onClose,
  wide = false,
  children,
}: {
  onClose: () => void
  wide?: boolean
  children: ReactNode
}) {
  return (
    <Backdrop onClick={onClose}>
      <Panel $wide={wide} onClick={(e) => e.stopPropagation()}>
        {children}
      </Panel>
    </Backdrop>
  )
}
