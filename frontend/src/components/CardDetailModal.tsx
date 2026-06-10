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

        <div className="pa4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            className="db w-100 bn outline-none bg-transparent f3 fw7 font-serif mb2"
          />

          {card.metadata.summary && (
            <p className="ma0 mb3 f6" style={{ color: '#6B6862' }}>
              {card.metadata.summary}
            </p>
          )}

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note…"
            rows={card.type === 'note' ? 8 : 3}
            className="db w-100 bn outline-none br3 pa3 f6 font-serif mb3 resize-none"
            style={{ background: '#FFF7E8', color: '#3D3A34' }}
          />

          <div className="mb2">
            {card.tags.map((t) => (
              <TagPill key={t} tag={t} />
            ))}
          </div>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tags, comma, separated"
            className="db w-100 bn outline-none bg-transparent f7 mb3"
            style={{ color: '#6B6862' }}
          />

          {card.url && (
            <a
              href={card.url}
              target="_blank"
              rel="noreferrer"
              className="db f7 mb3 no-underline truncate"
              style={{ color: '#FF6B4A' }}
            >
              {card.url} ↗
            </a>
          )}

          <div className="flex items-center gap-2 mt3">
            {dirty && (
              <button
                type="button"
                onClick={save}
                className="bn br-100 ph3 pv2 f7 fw6 cursor-pointer text-white"
                style={{ background: '#FF6B4A' }}
              >
                Save changes
              </button>
            )}
            {mode === 'DEFAULT' ? (
              <button type="button" onClick={() => onArchive(card.id)} className="ghost-btn bn br-100 ph3 pv2 f7 fw5 cursor-pointer bg-[#EFECE6]">
                Archive
              </button>
            ) : (
              <button type="button" onClick={() => onRestore(card.id)} className="bn br-100 ph3 pv2 f7 fw5 cursor-pointer bg-[#EFECE6]">
                Restore
              </button>
            )}
            <button
              type="button"
              onClick={() => onTrash(card.id)}
              className="bn br-100 ph3 pv2 f7 fw5 cursor-pointer bg-transparent"
              style={{ color: '#C0392B' }}
            >
              {mode === 'TRASH' ? 'Delete forever' : 'Trash'}
            </button>
            <span className="ml-auto f7" style={{ color: '#A6A29A' }}>
              {new Date(card.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    </Modal>
  )
}
