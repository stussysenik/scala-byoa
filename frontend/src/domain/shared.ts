// =============================================================================
// Domain bridge — typed adapters over the Scala.js shared module.
//
// Business rules (preview fallback chain, partitioning, save validation) are
// implemented ONCE in Scala (/shared) and cross-compiled; this file only
// converts between JSON strings and typed structures.
// =============================================================================

import {
  computePreview as computePreviewRaw,
  partitionByPreview as partitionRaw,
  validateCardForSave as validateRaw,
} from '../shared-scala/main.js'
import type { Card, SaveCardInput } from './card'

export type PreviewInfo =
  | { readonly _tag: 'HasPreview'; readonly url: string }
  | { readonly _tag: 'HasMultiplePreviews'; readonly urls: readonly string[] }
  | { readonly _tag: 'NoPreview' }
  | { readonly _tag: 'PreviewLoading'; readonly enrichmentStage?: string }
  | { readonly _tag: 'PreviewFailed'; readonly errors: readonly string[] }

export interface CardGroup {
  readonly key: string
  readonly label: string
  readonly hasPreview: boolean
  readonly items: readonly Card[]
}

export interface GroupedCards {
  readonly visualCards: CardGroup
  readonly nonVisualCards: CardGroup
  readonly groups: readonly CardGroup[]
}

export interface ValidationResult {
  readonly valid: boolean
  readonly reason: string | null
}

export function computePreviewInfo(card: Card): PreviewInfo {
  return JSON.parse(computePreviewRaw(JSON.stringify(card))) as PreviewInfo
}

export function validateCardForSave(input: SaveCardInput): ValidationResult {
  return JSON.parse(validateRaw(JSON.stringify(input))) as ValidationResult
}

export function partitionByPreview(cards: readonly Card[]): GroupedCards {
  const { visualIds, nonVisualIds } = JSON.parse(partitionRaw(JSON.stringify(cards))) as {
    visualIds: string[]
    nonVisualIds: string[]
  }
  const byId = new Map(cards.map((c) => [c.id, c]))
  const pick = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? [])

  const visual = pick(visualIds)
  const nonVisual = pick(nonVisualIds)

  const visualCards: CardGroup = {
    key: 'visual',
    label: visual.length > 0 ? `Cards · ${visual.length}` : 'Cards',
    hasPreview: true,
    items: visual,
  }
  const nonVisualCards: CardGroup = {
    key: 'no-preview',
    label: nonVisual.length > 0 ? `No preview · ${nonVisual.length}` : 'No preview',
    hasPreview: false,
    items: nonVisual,
  }
  const groups: CardGroup[] = []
  if (visual.length > 0) groups.push(visualCards)
  if (nonVisual.length > 0) groups.push(nonVisualCards)

  return { visualCards, nonVisualCards, groups }
}
