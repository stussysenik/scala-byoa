// =============================================================================
// Scala.js bridge tests — round-trip real cards through the cross-compiled
// domain module (preview chain, partitioning, validation).
// =============================================================================

import { describe, expect, it } from 'vitest'
import type { Card } from './card'
import { computePreviewInfo, partitionByPreview, validateCardForSave } from './shared'

function card(overrides: Partial<Card>): Card {
  return {
    id: 'c1',
    userId: 'demo',
    type: 'article',
    title: 'T',
    content: null,
    url: null,
    imageUrl: null,
    metadata: {},
    tags: [],
    createdAt: '2026-06-11T00:00:00Z',
    updatedAt: '2026-06-11T00:00:00Z',
    deletedAt: null,
    archivedAt: null,
    ...overrides,
  }
}

describe('computePreviewInfo', () => {
  it('imageUrl yields HasPreview', () => {
    const info = computePreviewInfo(card({ imageUrl: 'https://img/x.jpg' }))
    expect(info).toEqual({ _tag: 'HasPreview', url: 'https://img/x.jpg' })
  })

  it('processing metadata yields PreviewLoading with its stage', () => {
    const info = computePreviewInfo(
      card({ metadata: { processing: true, enrichmentStage: 'fetching' } }),
    )
    expect(info._tag).toBe('PreviewLoading')
    if (info._tag === 'PreviewLoading') expect(info.enrichmentStage).toBe('fetching')
  })

  it('a note renders its own content', () => {
    const info = computePreviewInfo(card({ type: 'note', content: 'hello' }))
    expect(info).toEqual({ _tag: 'HasPreview', url: '__note_content__' })
  })

  it('a bare link has NoPreview', () => {
    expect(computePreviewInfo(card({ url: 'https://a.b' }))._tag).toBe('NoPreview')
  })
})

describe('partitionByPreview', () => {
  it('splits visual from non-visual and keeps loading cards visual', () => {
    const visual = card({ id: 'v', imageUrl: 'https://img/x.jpg' })
    const loading = card({ id: 'l', metadata: { processing: true } })
    const bare = card({ id: 'b', url: 'https://a.b' })

    const grouped = partitionByPreview([visual, loading, bare])
    expect(grouped.visualCards.items.map((c) => c.id)).toEqual(['v', 'l'])
    expect(grouped.nonVisualCards.items.map((c) => c.id)).toEqual(['b'])
    expect(grouped.visualCards.label).toBe('Cards · 2')
  })
})

describe('validateCardForSave', () => {
  it('accepts a URL save', () => {
    expect(validateCardForSave({ url: 'https://a.b/c' }).valid).toBe(true)
  })

  it('accepts a note with content', () => {
    expect(validateCardForSave({ type: 'note', content: 'x' }).valid).toBe(true)
  })

  it('rejects an empty save with a reason', () => {
    const verdict = validateCardForSave({})
    expect(verdict.valid).toBe(false)
    expect(verdict.reason).toBeTruthy()
  })

  it('rejects a malformed URL', () => {
    expect(validateCardForSave({ url: 'not a url' }).valid).toBe(false)
  })
})
