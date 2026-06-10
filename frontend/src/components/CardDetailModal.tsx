import { useState } from 'react'
import type { Card, CardMode } from '../domain/card'
import { computePreviewInfo } from '../domain/shared'
import type { CardPatch } from '../effects/cards'
import { Modal } from './Modal'
import { TagPill } from './TagPill'

/** Detail view. Edits are collected locally and dispatched as one EDIT_CARD
  * intent — the machine owns what happens next.
  */
export function CardDetailModal({
  card,
  mode,
  onClose,
  onEdit,
  onArchive,
  onRestore,
  onTrash,
}: {
  card: Card
  mode: CardMode
  onClose: () => void
  onEdit: (id: string, patch: CardPatch) => void
  onArchive: (id: string) => void
  onRestore: (id: string) => void
  onTrash: (id: string) => void
}) {
  const [title, setTitle] = useState(card.title ?? '')
  const [note, setNote] = useState(card.content ?? '')
  const [tags, setTags] = useState(card.tags.join(', '))

  const preview = computePreviewInfo(card)
  const imageUrl =
    preview._tag === 'HasPreview' && preview.url !== '__note_content__'
      ? preview.url
      : preview._tag === 'HasMultiplePreviews'
        ? preview.urls[0]
        : null

  const dirty =
    title !== (card.title ?? '') ||
    note !== (card.content ?? '') ||
    tags !== card.tags.join(', ')

  const save = () =>
    onEdit(card.id, {
      title,
      content: note,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    })

  return (
    <Modal onClose={onClose} wide={imageUrl !== null}>
      <div className={imageUrl ? 'md:grid md:grid-cols-2' : ''}>
        {imageUrl && (
          <img src={imageUrl} alt={card.title ?? ''} className="db w-100 h-full object-cover" />
        )}

        {/* min-w-0 lets the grid column shrink — long titles no longer overflow */}
        <div className="pa4 min-w-0">
          <input
            name="title"
            id="detail-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            className="db w-100 bn outline-none bg-transparent f4 fw6 mb2 text-ink"
          />

          {card.metadata.summary && (
            <p className="ma0 mb3 f6 text-muted">{card.metadata.summary}</p>
          )}

          <textarea
            name="note"
            id="detail-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note…"
            rows={card.type === 'note' ? 8 : 3}
            className="db w-100 outline-none rounded-[4px] pa3 f6 font-serif mb3 resize-none bg-white text-ink border-1 border-solid border-hairline focus:border-ink"
          />

          <div className="mb2">
            {card.tags.map((t) => (
              <TagPill key={t} tag={t} />
            ))}
          </div>
          <input
            name="tags"
            id="detail-tags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tags, comma, separated"
            className="db w-100 bn outline-none bg-transparent mono-meta mb3 text-muted"
          />

          {card.url && (
            <a
              href={card.url}
              target="_blank"
              rel="noreferrer"
              className="db mono-meta mb3 no-underline truncate normal-case text-accent"
            >
              {card.url} ↗
            </a>
          )}

          <div className="flex items-center gap-2 mt3">
            {dirty && (
              <button
                type="button"
                onClick={save}
                className="bn rounded-[4px] ph3 pv2 mono-meta fw5 cursor-pointer text-white bg-accent hover:bg-[#0033CC]"
              >
                Save changes
              </button>
            )}
            {mode === 'DEFAULT' ? (
              <button
                type="button"
                onClick={() => onArchive(card.id)}
                className="rounded-[4px] ph3 pv2 mono-meta fw5 cursor-pointer bg-transparent border-1 border-solid border-hairline text-ink hover:border-ink"
              >
                Archive
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRestore(card.id)}
                className="rounded-[4px] ph3 pv2 mono-meta fw5 cursor-pointer bg-transparent border-1 border-solid border-hairline text-ink hover:border-ink"
              >
                Restore
              </button>
            )}
            <button
              type="button"
              onClick={() => onTrash(card.id)}
              className="bn rounded-[4px] ph3 pv2 mono-meta fw5 cursor-pointer bg-transparent"
              style={{ color: '#C0392B' }}
            >
              {mode === 'TRASH' ? 'Delete forever' : 'Trash'}
            </button>
            <span className="ml-auto mono-meta text-muted">
              {new Date(card.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    </Modal>
  )
}
