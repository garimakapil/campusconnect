import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { searchExplore } from '../../services/auth'

const filters = [
  { id: 'all', label: 'All' },
  { id: 'people', label: 'People' },
  { id: 'questions', label: 'Questions' },
  { id: 'posts', label: 'Posts' },
  { id: 'opportunities', label: 'Opportunities' },
]

function ResultIcon({ type }) {
  const base = { width: 21, height: 21, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (type === 'people') return <svg {...base}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
  if (type === 'questions') return <svg {...base}><path d="M9.5 9a2.6 2.6 0 1 1 4.7 1.5c-.8 1-2.2 1.4-2.2 3" /><path d="M12 17.5h.01M4 4h16v16H4z" /></svg>
  if (type === 'posts') return <svg {...base}><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" /></svg>
  return <svg {...base}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18m-11 0v2h4v-2" /></svg>
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value))
}

function ExplorePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  function setQuery(value) {
    setSearchParams(value ? { q: value } : {}, { replace: true })
  }
  const [filter, setFilter] = useState('all')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const data = await searchExplore(query, filter)
        if (alive) { setResults(data.results || []); setError('') }
      } catch (err) {
        if (alive) setError(err.message || 'Search is temporarily unavailable.')
      } finally {
        if (alive) setLoading(false)
      }
    }, 220)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [query, filter])

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header><p className="page-eyebrow">Find your next connection</p><h1 className="page-title">Explore CampusConnect</h1><p className="page-description">Search verified people, questions, posts, and opportunities across your campus.</p></header>
      <div className="surface-card p-4 sm:p-6"><label htmlFor="explore-search" className="sr-only">Search CampusConnect</label><div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-50"><svg className="h-5 w-5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg><input id="explore-search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people, questions, posts, or opportunities" className="h-14 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 sm:text-base" /></div>
        <div role="group" aria-label="Filter search results" className="mt-4 flex gap-2 overflow-x-auto pb-1">{filters.map((item) => <button type="button" key={item.id} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={'shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ' + (filter === item.id ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>{item.label}</button>)}</div>
      </div>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="space-y-3">{loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Searching CampusConnect...</div> : results.length ? results.map((item) => <button key={item.type + '-' + item.id} onClick={() => navigate(item.target_url)} className="group flex w-full items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md sm:p-6"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><ResultIcon type={item.type} /></span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="text-base font-semibold text-slate-900 group-hover:text-blue-700">{item.title}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium capitalize text-slate-600">{item.type}</span>{item.detail && <span className="text-xs text-slate-500">{item.detail}</span>}</span><span className="mt-2 block text-sm leading-6 text-slate-600">{item.summary}</span><span className="mt-3 block text-xs text-slate-400">{item.author} | {formatDate(item.created_at)}</span></span><span className="pt-1 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600">View</span></button>) : <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><ResultIcon type={filter === 'all' ? 'people' : filter} /></span><h2 className="mt-4 text-base font-semibold text-slate-900">No results found</h2><p className="mt-1 text-sm text-slate-500">Try a different search or choose another category.</p></div>}</div>
    </section>
  )
}

export default ExplorePage
