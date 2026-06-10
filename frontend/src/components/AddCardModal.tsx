import { useState } from 'react'
import type { FeedError, SaveCardInput } from '../domain/card'
import { validateCardForSave } from '../domain/shared'
import { Modal } from './Modal'

type Tab = 'link' | 'note'

/** Capture form. The only outputs are CLOSE_ADD and SUBMIT_SAVE intents;
  * saving/busy/error all live in the machine. Validation preview comes from
  * the shared Scala domain — same rule the backend enforces.
  */
export function AddCardModal({
  busy,
  error,
  onClose,
  onSubmit,
}: {
  busy: boolean
  error: FeedError | null
  onClose: () => void
  onSubmit: (input: SaveCardInput) => void
}) {
  const [tab, setTab] = useState<Tab>('link')
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')

  const input: SaveCardInput =
    tab === 'link'
      ? {
          url: url.trim(),
          title: title.trim() || undefined,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        }
      : {
          type: 'note',
          title: title.trim() || undefined,
          content: content.trim() || undefined,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        }

  const verdict = validateCardForSave(input)

  return (
    <Modal onClose={onClose}>
      <div className="pa4">
        <div className="flex gap-2 mb3">
          {(['link', 'note'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="mono-meta fw5 ph3 pv1 cursor-pointer rounded-[4px]"
              style={{
                background: tab === t ? '#111111' : 'transparent',
                color: tab === t ? '#FFFFFF' : '#888888',
                border: tab === t ? '1px solid #111111' : '1px solid #E2E2E2',
              }}
            >
              {t === 'link' ? 'Save a link' : 'Write a note'}
            </button>
          ))}
        </div>

        {tab === 'link' ? (
          <input
            autoFocus
            name="url"
            id="add-card-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https:// — paste anything"
            className="db w-100 outline-none rounded-[4px] pa3 f6 font-mono mb2 bg-white border-1 border-solid border-hairline focus:border-ink"
          />
        ) : (
          <textarea
            autoFocus
            name="content"
            id="add-card-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="A thought worth keeping…"
            rows={6}
            className="db w-100 outline-none rounded-[4px] pa3 f5 font-serif mb2 resize-none bg-white text-ink border-1 border-solid border-hairline focus:border-ink"
          />
        )}

        <input
          name="title"
          id="add-card-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          className="db w-100 bn outline-none bg-transparent f6 mb2 text-ink"
        />
        <input
          name="tags"
          id="add-card-tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="tags, comma, separated"
          className="db w-100 bn outline-none bg-transparent mono-meta mb3 text-muted"
        />

        {error && (
          <p className="ma0 mb2 f7" style={{ color: '#C0392B' }}>
            {error.message}
          </p>
        )}
        {verdict.valid && verdict.reason && (
          <p className="ma0 mb2 mono-meta text-muted">{verdict.reason}</p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy || !verdict.valid}
            onClick={() => onSubmit(input)}
            className="bn rounded-[4px] ph4 pv2 mono-meta fw5 cursor-pointer text-white bg-accent hover:bg-[#0033CC] disabled:opacity-40"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bn bg-transparent mono-meta fw5 cursor-pointer text-muted"
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  )
}
