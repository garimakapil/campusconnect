import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getQuestions, getPosts, getOpportunities, getPeople, getUnreadNotificationCount } from '../../services/auth'
import Icon from '../../components/ui/Icon'

const list = data => Array.isArray(data) ? data : data?.results || []
const dateValue = value => value ? new Date(value).getTime() || 0 : 0
const formatDate = value => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value)) : ''

export default function HomePage() {
  const { profile } = useOutletContext() || {}
  const [data, setData] = useState({ activity: null, upcoming: null, people: null, unread: null })
  const [partial, setPartial] = useState(false)
  useEffect(() => {
    let alive = true
    function update(values) {
      if (alive) setData(previous => ({ ...previous, ...values }))
    }
    function failed(values) {
      if (alive) setPartial(true)
      update(values)
    }
    Promise.allSettled([getQuestions(), getPosts()]).then(results => {
      if (!alive) return
      const [questions, posts] = results.map(result => result.status === 'fulfilled' ? result.value : null)
      if (results.some(result => result.status === 'rejected')) setPartial(true)
      update({ activity: [
        ...list(questions).map(item => ({ ...item, kind: 'Question', icon: 'ask', href: '/ask/questions/' + item.id })),
        ...list(posts).map(item => ({ ...item, kind: 'Post', icon: 'share', href: '/share' })),
      ].sort((a, b) => dateValue(b.created_at) - dateValue(a.created_at)).slice(0, 8) })
    })
    getOpportunities().then(opportunities => {
      const upcoming = list(opportunities).filter(item => dateValue(item.deadline) >= new Date().setHours(0, 0, 0, 0)).sort((a, b) => dateValue(a.deadline) - dateValue(b.deadline)).slice(0, 3)
      update({ upcoming })
    }).catch(() => failed({ upcoming: [] }))
    getPeople().then(people => update({ people: list(people).slice(0, 3) })).catch(() => failed({ people: [] }))
    getUnreadNotificationCount().then(unread => update({ unread: unread?.count ?? null })).catch(() => failed({ unread: null }))
    return () => { alive = false }
  }, [])
  const name = profile?.username
  return <div className="mx-auto max-w-7xl space-y-7">
    <header className="rounded-3xl border border-[#d5e1d4] bg-[#e5ede2] p-6 sm:p-8">
      <p className="page-eyebrow">Campus dashboard</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#20362a] sm:text-4xl">{name ? 'Welcome back, ' + name : 'Welcome to CampusConnect'}</h1>
      <p className="mt-2 text-sm leading-6 text-[#526356] sm:text-base">Catch up on your campus community and find your next opportunity.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {[['Ask a question', '/ask?compose=1', 'ask'], ['Share a post', '/share?compose=1', 'share'], ['Find people', '/connect', 'connect']].map(([label, href, icon]) => <Link key={href} to={href} className="btn-secondary inline-flex items-center gap-2 bg-white"><Icon name={icon} size={17} />{label}</Link>)}
      </div>
    </header>
    {partial && <p role="status" className="rounded-xl bg-[#f7eee9] p-3 text-sm text-[#73412d]">Some dashboard sections could not be loaded. Refresh the page to try again.</p>}
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-3" aria-labelledby="activity-title">
        <div className="flex items-center justify-between"><div><p className="page-eyebrow">Community</p><h2 id="activity-title" className="text-xl font-bold text-[#20362a]">Recent activity</h2></div><Link to="/explore" className="text-sm font-semibold text-[#356047]">Explore all</Link></div>
        {!data.activity ? <p role="status" className="surface-card p-6 text-sm text-[#647267]">Loading activity…</p> : data.activity.length === 0 ? <div className="surface-card p-6"><p className="font-semibold">No recent activity to show</p><Link to="/ask" className="mt-2 inline-block text-sm text-[#356047]">Browse questions</Link></div> : data.activity.map(item => <article key={item.kind + item.id} className="surface-card p-5">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8eee6] text-[#356047]"><Icon name={item.icon} /></span><div><p className="text-sm font-semibold text-[#263b2d]">{item.is_anonymous ? 'Anonymous' : item.author_name || 'Campus member'}</p><p className="text-xs text-[#657468]">{item.kind} · {formatDate(item.created_at)}</p></div></div>
          <Link to={item.href} className="mt-4 block text-lg font-semibold text-[#20362a] hover:underline">{item.title || 'Community post'}</Link>
          <p className="mt-1 line-clamp-3 text-sm leading-6 text-[#526356]">{item.description || item.content}</p>
          <Link to={item.href} className="mt-3 inline-block text-sm font-semibold text-[#356047]">{item.kind === 'Question' ? 'View question' : 'View posts'} →</Link>
        </article>)}
      </section>
      <aside className="space-y-4">
        <section className="surface-card p-5"><div className="flex items-center justify-between gap-2"><h2 className="font-bold text-[#20362a]">Upcoming deadlines</h2><Icon name="calendar" className="text-[#526e5a]" /></div>
          {!data.upcoming ? <p className="mt-3 text-sm text-[#647267]">Loading…</p> : data.upcoming.length ? <div className="mt-3 divide-y divide-[#e2e5df]">{data.upcoming.map(item => <Link key={item.id} to="/opportunities" className="block py-3"><span className="text-xs font-semibold text-[#a45e42]">Due {formatDate(item.deadline)}</span><span className="mt-1 block text-sm font-semibold text-[#263b2d]">{item.title}</span></Link>)}</div> : <p className="mt-3 text-sm text-[#647267]">No upcoming deadlines yet.</p>}
          <Link to="/opportunities" className="mt-2 inline-block text-sm font-semibold text-[#356047]">View opportunities →</Link>
        </section>
        <section className="surface-card p-5"><h2 className="font-bold text-[#20362a]">People to connect with</h2>
          {!data.people ? <p className="mt-3 text-sm text-[#647267]">Loading…</p> : data.people.length ? <div className="mt-3 divide-y divide-[#e2e5df]">{data.people.map(person => <Link key={person.user_id} to={'/connect/people/' + person.user_id} className="flex items-center gap-3 py-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8eee6] font-bold text-[#356047]">{(person.username || 'U')[0].toUpperCase()}</span><span><span className="block text-sm font-semibold">{person.username}</span><span className="block text-xs capitalize text-[#647267]">{person.department || person.user_type}</span></span></Link>)}</div> : <p className="mt-3 text-sm text-[#647267]">Explore the campus network.</p>}
          <Link to="/connect" className="mt-2 inline-block text-sm font-semibold text-[#356047]">Find people →</Link>
        </section>
        <Link to="/notifications" className="surface-card flex items-center gap-3 p-5"><Icon name="notifications" className="text-[#356047]" /><span className="text-sm font-semibold">{data?.unread == null ? 'Notifications' : data.unread + ' unread notifications'}</span></Link>
      </aside>
    </div>
  </div>
}
