import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getQuestions, getPosts, getOpportunities, getPeople } from '../../services/auth'
import Icon from '../../components/ui/Icon'
import SaveButton from '../../components/ui/SaveButton'

const tabs = ['For you', 'Questions', 'Posts']
const list = value => Array.isArray(value) ? value : value?.results || []
const timestamp = value => new Date(value).getTime() || 0
function dateLabel(value) {
  return timestamp(value) ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value)) : ''
}
function Avatar({ name, size = '' }) {
  const initial = (name || 'Member').trim()[0]?.toUpperCase() || 'M'
  const tone = (initial.charCodeAt(0) % 4) + 1
  return <span aria-hidden="true" className={`feed-avatar tone-${tone} ${size}`}>{initial}</span>
}
function FeedItem({ item, username }) {
  const author = item.is_anonymous ? 'Anonymous' : item.author_name || 'Campus member'
  return <article className="feed-item">
    <div className="feed-author"><Avatar name={author} /><div><strong>{author}</strong><p>{item.kind} <span aria-hidden="true">·</span> {dateLabel(item.created_at)}</p></div><span className="feed-kind">{item.kind}</span></div>
    <Link to={item.href} className="feed-item-title">{item.title || 'Community post'}</Link>
    <p className="feed-item-body">{item.description || item.content}</p>
    <div className="feed-item-actions"><Link to={item.href} className="feed-action"><Icon name={item.kind === 'Question' ? 'ask' : 'share'} size={17} /> {item.kind === 'Question' ? 'View question' : 'View post'}</Link>
      <SaveButton username={username} item={{ key: item.kind.toLowerCase() + ':' + item.id, kind: item.kind, title: item.title || 'Community post', href: item.href }} />
    </div>
  </article>
}
export default function HomePage() {
  const { profile } = useOutletContext() || {}
  const [feed, setFeed] = useState(null)
  const [opportunities, setOpportunities] = useState(null)
  const [people, setPeople] = useState(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState('For you')
  useEffect(() => {
    let active = true
    const fail = () => { if (active) setFailed(true) }
    Promise.allSettled([getQuestions(), getPosts()]).then(results => {
      if (!active) return
      if (results.some(result => result.status === 'rejected')) fail()
      const [questions, posts] = results.map(result => result.status === 'fulfilled' ? list(result.value) : [])
      setFeed([
        ...questions.map(item => ({ ...item, kind: 'Question', href: '/ask/questions/' + item.id })),
        ...posts.map(item => ({ ...item, kind: 'Post', href: '/share#post-' + item.id })),
      ].sort((a, b) => timestamp(b.created_at) - timestamp(a.created_at)))
    })
    getOpportunities().then(data => { if (active) setOpportunities(list(data).filter(item => timestamp(item.deadline) >= new Date().setHours(0, 0, 0, 0)).sort((a, b) => timestamp(a.deadline) - timestamp(b.deadline)).slice(0, 3)) }).catch(() => { fail(); if (active) setOpportunities([]) })
    getPeople().then(data => { if (active) setPeople(list(data).slice(0, 3)) }).catch(() => { fail(); if (active) setPeople([]) })
    return () => { active = false }
  }, [])
  const visible = feed?.filter(item => tab === 'For you' || (tab === 'Questions' ? item.kind === 'Question' : item.kind === 'Post')).slice(0, 20)
  return <div className="social-home">
    <aside className="home-profile-rail" aria-label="Your profile">
      <section className="home-profile-card">
        <div className="home-profile-cover" aria-hidden="true" />
        <div className="home-profile-info">
          <Avatar name={profile?.username} />
          <Link to="/profile" className="home-profile-name">{profile?.username || 'My profile'}</Link>
          <p>{[profile?.job_title, profile?.company].filter(Boolean).join(' at ') || profile?.department || profile?.user_type || 'Campus member'}</p>
        </div>
        <div className="home-profile-stats">
          {[['Connections', profile?.connections_count], ['Followers', profile?.followers_count]].map(([label, count]) =>
            <Link key={label} to="/profile"><span>{label}</span><strong>{count ?? '—'}</strong></Link>)}
        </div>
        <Link className="home-profile-link" to="/profile">View your profile</Link>
      </section>
      <section className="home-quick-links"><h2>Quick links</h2>
        <Link to="/saved"><Icon name="bookmark" size={17} /> Saved items</Link>
        <Link to="/groups"><Icon name="connect" size={17} /> Your groups</Link>
        <Link to="/mentorship"><Icon name="mentorship" size={17} /> Mentorship</Link>
      </section>
    </aside>
    <div className="social-main">
      <div className="home-feed-tabs" role="group" aria-label="Filter feed">{tabs.map(value => <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}>{value}</button>)}</div>
      <section className="feed-composer" aria-label="Create community content"><div className="composer-top"><Avatar name={profile?.username} /><Link to="/share?compose=1" className="composer-prompt">Share an update with your community</Link></div>
        <div className="composer-tools"><Link to="/share?compose=1"><Icon name="share" size={17} /> Create post</Link><Link to="/ask?compose=1"><Icon name="ask" size={17} /> Ask a question</Link><Link to="/opportunities"><Icon name="opportunities" size={17} /> Opportunities</Link></div>
      </section>
      {failed && <p role="status" className="storage-note">Some activity could not be loaded. Try refreshing the page.</p>}
      {!visible ? <p className="feed-empty" role="status">Loading your feed…</p> : visible.length ? <div className="feed-stream">{visible.map(item => <FeedItem key={item.kind + item.id} item={item} username={profile?.username} />)}</div> : <div className="feed-empty"><strong>No activity here yet</strong><p>Start a conversation with the community.</p><Link to="/share?compose=1" className="text-link">Create a post</Link></div>}
    </div>
    <aside className="social-rail" aria-label="Community highlights">
      <section className="rail-panel"><div className="rail-heading"><span className="rail-icon"><Icon name="calendar" size={19} /></span><h2>Upcoming deadlines</h2></div>
        {!opportunities ? <p className="rail-muted">Loading…</p> : opportunities.length ? <div className="rail-list">{opportunities.map(item => <Link key={item.id} to={'/opportunities#opportunity-' + item.id}><small>{dateLabel(item.deadline)}</small><strong>{item.title}</strong></Link>)}</div> : <p className="rail-muted">No upcoming deadlines.</p>}
        <Link to="/opportunities" className="rail-link">Explore opportunities <span aria-hidden="true">›</span></Link>
      </section>
      <section className="rail-panel"><div className="rail-heading"><span className="rail-icon"><Icon name="connect" size={19} /></span><h2>People to follow</h2></div>
        {!people ? <p className="rail-muted">Loading…</p> : people.length ? <div className="rail-list">{people.map(person => <Link className="rail-person" key={person.user_id} to={'/connect/people/' + person.user_id}><Avatar name={person.username} size="small" /><span><strong>{person.username}</strong><small>{person.department || person.user_type}</small></span></Link>)}</div> : <p className="rail-muted">Explore your campus network.</p>}
        <Link to="/connect" className="rail-link">Find people <span aria-hidden="true">›</span></Link>
      </section>
    </aside>
  </div>
}
