import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { searchExplore } from '../../services/auth'
import AppPageHeader from '../../components/ui/AppPageHeader'
import Icon from '../../components/ui/Icon'

const filters = [['all', 'All'], ['people', 'People'], ['questions', 'Questions'], ['posts', 'Posts'], ['opportunities', 'Opportunities']]
const icons = { people: 'profile', questions: 'ask', posts: 'share', opportunities: 'opportunities' }
const destinations = [
  { title: 'People', detail: 'Find students, alumni and faculty', path: '/connect', icon: 'connect' },
  { title: 'Questions', detail: 'Find advice and discussions', path: '/ask', icon: 'ask' },
  { title: 'Opportunities', detail: 'Browse openings and events', path: '/opportunities', icon: 'opportunities' },
]
function Result({ item, open }) {
  return <button type="button" className="search-result-card" onClick={() => open(item.target_url)}>
    <span className="search-result-icon"><Icon name={icons[item.type] || 'explore'} /></span>
    <span className="search-result-copy"><span className="search-result-title">{item.title}<span>{item.type}</span></span>
      {item.summary && <span className="search-result-summary">{item.summary}</span>}
      {item.author && <span className="search-result-meta">{item.author}</span>}
    </span>
  </button>
}
export default function ExplorePage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const [filter, setFilter] = useState('all')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!query.trim()) return
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try { const data = await searchExplore(query.trim(), filter); if (active) { setResults(data.results || []); setError('') } }
      catch { if (active) setError('Search is temporarily unavailable.') }
      finally { if (active) setLoading(false) }
    }, 250)
    return () => { active = false; window.clearTimeout(timer) }
  }, [query, filter])
  return <section className="explore-page">
    <AppPageHeader kind="explore" title="Explore" description="Discover where to go in CampusConnect." />
    <div className="connect-search"><Icon name="explore" />
      <input type="search" aria-label="Search CampusConnect" value={query}
        onChange={e => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        placeholder="Search people, posts, questions and opportunities" />
    </div>
    {!query.trim() ? <section className="explore-discovery">
      <h2>Browse the community</h2>
      <div className="explore-destinations">{destinations.map(item => <Link key={item.path} to={item.path}>
        <span className="search-result-icon"><Icon name={item.icon} /></span>
        <strong>{item.title}</strong><p>{item.detail}</p>
      </Link>)}</div>
      <p className="explore-hint">Search above to find matching people, posts, questions or opportunities across the app.</p>
    </section> : <>
      <div className="feed-tabs" role="group" aria-label="Filter search results">{filters.map(([id, label]) =>
        <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
      {error ? <p role="alert" className="storage-note">{error}</p> : loading ? <p role="status" className="feed-empty">Searching…</p> :
        results.length ? <div className="search-results">{results.map(item => <Result key={item.type + '-' + item.id} item={item} open={navigate} />)}</div> :
        <div className="feed-empty"><strong>No results found</strong><p>Try another search or category.</p></div>}
    </>}
  </section>
}
