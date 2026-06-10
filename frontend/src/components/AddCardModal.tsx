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
              className="bn br-100 ph3 pv1 f7 fw6 ttu cursor-pointer"
              style={{
                background: tab === t ? '#1A1A1A' : '#EFECE6',
                color: tab === t ? '#FFF' : '#6B6862',
                letterSpacing: '0.06em',
              }}
            >
              {t === 'link' ? 'Save a link' : 'Write a note'}
            </button>
          ))}
        </div>

        {tab === 'link' ? (
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https:// — paste anything"
            className="db w-100 bn outline-none br3 pa3 f5 mb2 bg-white card-shadow"
          />
        ) : (
          <textarea
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="A thought worth keeping…"
            rows={6}
            className="db w-100 bn outline-none br3 pa3 f5 font-serif mb2 resize-none"
            style={{ background: '#FFF7E8', color: '#3D3A34' }}
          />
        )}

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          className="db w-100 bn outline-none bg-transparent f6 mb2"
        />
        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="tags, comma, separated"
          className="db w-100 bn outline-none bg-transparent f7 mb3"
          style={{ color: '#6B6862' }}
        />

        {error && (
          <p className="ma0 mb2 f7" style={{ color: '#C0392B' }}>
            {error.message}
          </p>
        )}
        {verdict.valid && verdict.reason && (
          <p className="ma0 mb2 f7" style={{ color: '#A6A29A' }}>
            {verdict.reason}
          </p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy || !verdict.valid}
            onClick={() => onSubmit(input)}
            className="bn br-100 ph4 pv2 f6 fw6 cursor-pointer text-white disabled:opacity-40"
            style={{ background: '#FF6B4A' }}
          >
            {busy ? 'Saving…' : 'Save to your mind'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bn bg-transparent f7 fw5 cursor-pointer"
            style={{ color: '#6B6862' }}
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  )
}
