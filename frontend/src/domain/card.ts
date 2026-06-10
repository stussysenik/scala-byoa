// =============================================================================
// Domain — Card types (mirrors the Scala domain model in /shared)
// =============================================================================

export type CardType =
  | 'image'
  | 'video'
  | 'movie'
  | 'social'
  | 'product'
  | 'book'
  | 'article'
  | 'audio'
  | 'note'
  | 'website'
  | 'link'

export interface CardMetadata {
  readonly summary?: string
  readonly colors?: readonly string[]
  readonly images?: readonly string[]
  readonly colorCategory?: 'warm' | 'cool' | 'monochrome' | 'vibrant' | 'muted' | 'mixed'
  readonly price?: string
  readonly author?: string
  readonly authorHandle?: string
  readonly readingTime?: number
  readonly platform?: string
  readonly duration?: string
  readonly processing?: boolean
  readonly enrichmentError?: string
  readonly enrichmentStage?: string
  readonly previewSource?: string
  readonly isCarousel?: boolean
  readonly carouselPending?: boolean
  readonly carouselExtracted?: boolean
  readonly engagement?: {
    readonly likes?: number | string
    readonly retweets?: number | string
    readonly views?: number | string
    readonly comments?: number | string
  }
}

export interface Card {
  readonly id: string
  readonly userId: string
  readonly type: CardType
  readonly title: string | null
  readonly content: string | null
  readonly url: string | null
  readonly imageUrl: string | null
  readonly metadata: CardMetadata
  readonly tags: readonly string[]
  readonly createdAt: string
  readonly updatedAt: string
  readonly deletedAt: string | null
  readonly archivedAt: string | null
}

export interface SaveCardInput {
  readonly url?: string
  readonly type?: CardType
  readonly title?: string
  readonly content?: string
  readonly imageUrl?: string
  readonly tags?: readonly string[]
}

export type CardMode = 'DEFAULT' | 'ARCHIVE' | 'TRASH'

export interface FeedError {
  readonly _tag: 'FeedError'
  readonly message: string
  readonly code?: string
}

export const mkFeedError = (message: string, code?: string): FeedError => ({
  _tag: 'FeedError',
  message,
  code,
})
