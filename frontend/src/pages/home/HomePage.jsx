import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getQuestions, getPosts, getOpportunities, getPeople, getUnreadNotificationCount } from '../../services/auth'
import Icon from '../../components/ui/Icon'
import { CampusArt } from '../../components/ui/CampusArt'
import SaveButton from '../../components/ui/SaveButton'

const list = data => Array.isArray(data) ? data : data?.results || []
const dateValue = value => value ? new Date(value).getTime() || 0 : 0
const formatDate = value => dateValue(value) ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value)) : ''
const filters = ['All activity', 'Questions', 'Posts']
const profileTerms = profile => [profile?.department, profile?.skills, profile?.interests]
  .filter(Boolean).flatMap(value => String(value).toLowerCase().split(/[,;|]/))
  .map(value => value.trim()).filter(value => value.length >= 4)
const matchScore = (item, terms) => {
  const text = [item.title, item.description, item.department, item.skills, item.interests, item.organization].filter(Boolean).join(' ').toLowerCase()
  return terms.filter(term => text.includes(term)).length
}

export default function HomePage() {
  const { profile } = useOutletContext() || {}
  const [data, setData] = useState({ activity: null, upcoming: null, people: null, unread: null })
  const [partial, setPartial] = useState(false)
  const [filter, setFilter] = useState('All activity')
  useEffect(() => {
    let alive = true
    const update = values => { if (alive) setData(previous => ({ ...previous, ...values })) }
    const failed = values => { if (alive) setPartial(true); update(values) }
    Promise.allSettled([getQuestions(), getPosts()]).then(results => {
      if (!alive) return
      const [questions, posts] = results.map(result => result.status === 'fulfilled' ? result.value : null)
      if (results.some(result => result.status === 'rejected')) setPartial(true)
      update({ activity: [
        ...list(questions).map(item => ({ ...item, kind: 'Question', href: '/ask/questions/' + item.id })),
        ...list(posts).map(item => ({ ...item, kind: 'Post', href: '/share#post-' + item.id })),
      ].sort((a, b) => dateValue(b.created_at) - dateValue(a.created_at)).slice(0, 20) })
    })
    getOpportunities().then(opportunities => {
      const upcoming = list(opportunities).filter(item => dateValue(item.deadline) >= new Date().setHours(0, 0, 0, 0)).sort((a, b) => dateValue(a.deadline) - dateValue(b.deadline))
      update({ upcoming })
    }).catch(() => failed({ upcoming: [] }))
    getPeople().then(people => update({ people: list(people) })).catch(() => failed({ people: [] }))
    getUnreadNotificationCount().then(unread => update({ unread: unread?.count ?? null })).catch(() => failed({ unread: null }))
    return () => { alive = false }
  }, [])
  const activity = data.activity?.filter(item => filter === 'All activity' || (filter === 'Questions' ? item.kind === 'Question' : item.kind === 'Post')).slice(0, 8)
  const terms = profileTerms(profile)
  const recommended = data.upcoming?.filter(item => matchScore(item, terms) > 0)
    .sort((a, b) => matchScore(b, terms) - matchScore(a, terms) || dateValue(a.deadline) - dateValue(b.deadline)).slice(0, 3)
  const people = data.people ? [...data.people].sort((a, b) => matchScore(b, terms) - matchScore(a, terms)).slice(0, 3) : null
  return <div className="page-wrap dashboard space-y-7">
    <header className="welcome-hero">
      <div className="welcome-copy">
        <p className="hero-eyebrow"><span /> Campus dashboard</p>
        <h1>Welcome back{profile?.username ? ', ' + profile.username : ''}<span className="hero-period">.</span></h1>
        <p className="hero-description">Your campus conversations, connections and opportunities, all in one place.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/ask?compose=1" className="hero-primary"><Icon name="ask" size={18} /> Ask a question</Link>
          <Link to="/share?compose=1" className="hero-secondary"><Icon name="share" size={18} /> Share a post</Link>
          <Link to="/connect" className="hero-secondary"><Icon name="connect" size={18} /> Find people</Link>
        </div>
      </div>
      <CampusArt className="hero-art" />
    </header>
    {partial && <p role="status" className="storage-note">Some sections could not be loaded. Refresh the page to try again.</p>}
    <div className="dashboard-grid">
      <section className="min-w-0 space-y-4" aria-labelledby="activity-title">
        <div className="section-heading"><div><p className="page-eyebrow">Community</p><h2 id="activity-title">Recent activity</h2></div><Link to="/explore" className="text-link">Explore all <span aria-hidden="true">↗</span></Link></div>
        <div className="filter-tabs" role="group" aria-label="Filter activity">{filters.map(value => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}</div>
        {!activity ? <p role="status" className="surface-card p-6">Loading activity…</p> : !activity.length ? <div className="surface-card empty-panel"><h3>No activity here yet</h3><Link className="text-link" to="/ask">Browse questions</Link></div> : activity.map(item => <article key={item.kind + item.id} className="surface-card activity-card">
          <div className="flex items-center gap-3">
            <span className={'activity-icon ' + (item.kind === 'Post' ? 'post-icon' : '')}><Icon name={item.kind === 'Question' ? 'ask' : 'share'} /></span>
            <div className="min-w-0"><p className="font-semibold text-ink">{item.is_anonymous ? 'Anonymous' : item.author_name || 'Campus member'}</p>
              <p className="meta-text">{item.kind} · {formatDate(item.created_at)}</p></div>
          </div>
          <Link to={item.href} className="activity-title">{item.title || 'Community post'}</Link>
          <p className="activity-description">{item.description || item.content}</p>
          <div className="activity-footer"><Link to={item.href} className="text-link">{item.kind === 'Question' ? 'View question' : 'View posts'} →</Link>
            <SaveButton username={profile?.username} item={{ key: item.kind.toLowerCase() + ':' + item.id, kind: item.kind, title: item.title || 'Community post', href: item.href }} /></div>
        </article>)}
      </section>
      <aside className="space-y-4">
        <section className="surface-card side-card"><div className="side-heading"><span className="side-icon lime-icon"><Icon name="calendar" /></span><div><p className="page-eyebrow">Coming up</p><h2>Deadlines</h2></div></div>
          {!data.upcoming ? <p className="meta-text">Loading…</p> : data.upcoming.length ? <div className="side-list">{data.upcoming.slice(0, 3).map(item => <Link key={item.id} to={'/opportunities#opportunity-' + item.id}><span className="deadline-label">Due {formatDate(item.deadline)}</span><strong>{item.title}</strong></Link>)}</div> : <p className="meta-text">No upcoming deadlines yet.</p>}
          <Link to="/opportunities" className="text-link">View opportunities →</Link>
        </section>
        {!!recommended?.length && <section className="surface-card side-card">
          <div className="side-heading"><span className="side-icon"><Icon name="opportunities" /></span><div><p className="page-eyebrow">Based on your profile</p><h2>Opportunities for you</h2></div></div>
          <div className="side-list">{recommended.map(item => <Link key={item.id} to={'/opportunities#opportunity-' + item.id}><span className="deadline-label">Due {formatDate(item.deadline)}</span><strong>{item.title}</strong></Link>)}</div>
        </section>}
        <section className="surface-card side-card"><div className="side-heading"><span className="side-icon"><Icon name="connect" /></span><div><p className="page-eyebrow">Your network</p><h2>People to connect with</h2></div></div>
          {!people ? <p className="meta-text">Loading…</p> : people.length ? <div className="side-list">{people.map(person => <Link key={person.user_id} to={'/connect/people/' + person.user_id} className="person-row">
            <span className="person-avatar">{(person.username || 'U')[0].toUpperCase()}</span><span className="min-w-0"><strong>{person.username}</strong><span className="meta-text">{person.department || person.user_type}</span></span>
          </Link>)}</div> : <p className="meta-text">Explore the campus network.</p>}
          <Link to="/connect" className="text-link">Find people →</Link>
        </section>
        <Link to="/notifications" className="notice-card"><Icon name="notifications" /><span>{data.unread == null ? 'Notifications' : data.unread + ' unread notification' + (data.unread === 1 ? '' : 's')}</span><span aria-hidden="true">→</span></Link>
      </aside>
    </div>
  </div>
}
