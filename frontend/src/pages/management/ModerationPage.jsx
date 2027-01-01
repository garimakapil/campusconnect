import { useCallback, useEffect, useState } from 'react'
import { getModerationQueue, moderateItem } from '../../services/auth'
import PosterPreview from '../../components/ui/PosterPreview'

const filters = [
  ['all', 'All queues'],
  ['questions', 'Questions'],
  ['answers', 'Answers'],
  ['comments', 'Comments'],
  ['posts', 'Posts'],
  ['opportunities', 'Opportunities'],
  ['events', 'Events'],
  ['reports', 'Safety reports'],
]

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function ModerationPage() {
  const [filter, setFilter] = useState('all')
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getModerationQueue(filter)
      setItems(data.results || [])
      setCounts(data.counts || {})
      setError('')
    } catch (err) {
      setError(err.message || 'Could not load the moderation queue.')
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    const timer = window.setTimeout(() => load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  async function act(item, action) {
    const key = `${item.kind}-${item.id}`
    setBusyId(key)
    setError('')
    setNotice('')
    try {
      await moderateItem(item.kind, item.id, action)
      setNotice(action === 'approve' ? 'Item approved and published.' : action === 'reject' ? 'Item rejected.' : 'Report status updated.')
      await load()
    } catch (err) {
      setError(err.message || 'Could not update this item.')
    } finally {
      setBusyId('')
    }
  }

  const totalPending = Object.values(counts).reduce((sum, value) => sum + value, 0)

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="page-eyebrow">Staff workspace</p>
          <h1 className="page-title">Moderation and safety</h1>
          <p className="page-description">Review pending community content and safety reports.</p>
        </div>
        <div className="surface-card min-w-36 px-5 py-3 text-right">
          <p className="text-2xl font-bold tracking-tight text-slate-900">{totalPending}</p>
          <p className="text-xs text-slate-500">items needing review</p>
        </div>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      <div role="group" aria-label="Filter moderation queue" className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2">
        {filters.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={'shrink-0 rounded-xl px-3 py-2 text-sm font-medium ' + (filter === id ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100')}>
            {label}{id !== 'all' && counts[id] > 0 ? ` (${counts[id]})` : ''}
          </button>
        ))}
      </div>

      {loading ? (
        <div role="status" className="surface-card p-10 text-center text-sm text-slate-500">Loading review queue...</div>
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((item) => {
            const key = `${item.kind}-${item.id}`
            const report = item.kind === 'reports'
            const busy = busyId === key
            return (
              <article key={key} className="surface-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">{report ? 'Safety report' : item.kind}</span>
                      {report && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700">{item.reason}</span>}
                    </div>
                    <h2 className="mt-3 text-base font-semibold text-slate-900">{item.title}</h2>
                  </div>
                  <time className="text-xs text-slate-400" dateTime={item.created_at}>{formatDate(item.created_at)}</time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.body}</p>
                {item.has_poster && <PosterPreview id={item.id} title={item.title} />}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p className="text-xs text-slate-500">{report ? `Reported by ${item.author} about ${item.reported_user}` : `Submitted by ${item.author}`}</p>
                  <div className="flex flex-wrap gap-2">
                    {report ? <>
                      <button disabled={busy} onClick={() => act(item, 'dismissed')} className="btn-secondary min-h-10 px-3 py-2 text-xs">Dismiss</button>
                      <button disabled={busy} onClick={() => act(item, 'reviewed')} className="btn-primary min-h-10 px-3 py-2 text-xs">{busy ? 'Updating...' : 'Mark reviewed'}</button>
                    </> : <>
                      <button disabled={busy} onClick={() => act(item, 'reject')} className="min-h-10 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50">Reject</button>
                      <button disabled={busy} onClick={() => act(item, 'approve')} className="btn-primary min-h-10 px-3 py-2 text-xs">{busy ? 'Updating...' : 'Approve'}</button>
                    </>}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700" aria-hidden="true">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m5 12 4 4L19 6" /></svg>
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Queue is clear</h2>
          <p className="mt-1 text-sm text-slate-500">There are no items in this review queue.</p>
        </div>
      )}
    </section>
  )
}

export default ModerationPage
