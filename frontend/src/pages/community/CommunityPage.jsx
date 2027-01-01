import CommunityHeader from '../../components/ui/CommunityHeader'
import { useCallback, useEffect, useState } from 'react'
import { communityRequest } from '../../services/community'

function useResource(path) {
  const [data, setData] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const reload = useCallback(async () => {
    try { setData(await communityRequest(path)); setError('') }
    catch { setError('Unable to load this section. Please try again.') }
    finally { setLoading(false) }
  }, [path])
  useEffect(() => {
    const timer = window.setTimeout(reload, 0)
    return () => window.clearTimeout(timer)
  }, [reload])
  return { data, error, loading, reload }
}
function Heading(props) { return <CommunityHeader {...props} /> }
function Feedback({ error, loading }) {
  return <>{error && <p role="alert" className="storage-note">{error}</p>}{loading && <p role="status">Loading…</p>}</>
}
function Field({ label, ...props }) {
  return <label className="block"><span className="field-label">{label}</span><input className="field-control" {...props} /></label>
}
function TextField({ label, ...props }) {
  return <label className="block"><span className="field-label">{label}</span><textarea className="field-control" rows={3} {...props} /></label>
}

export { default as MentorshipPage } from './MentorshipDirectory'

export function GroupsPage() {
  const { data, error, loading, reload } = useResource('groups/')
  const [name, setName] = useState(''), [description, setDescription] = useState('')
  const [selected, setSelected] = useState(null), [posts, setPosts] = useState([]), [draft, setDraft] = useState('')
  const [notice, setNotice] = useState('')
  const [composing, setComposing] = useState(false)
  async function action(path, payload) {
    try { await communityRequest(path, 'POST', payload); setNotice('Updated.'); await reload()
      if (selected) setPosts(await communityRequest('groups/' + selected + '/posts/')); return true
    } catch (err) { setNotice(err.message); return false }
  }
  async function open(id) {
    setSelected(id); setPosts([])
    try { setPosts(await communityRequest('groups/' + id + '/posts/')) } catch { setNotice('Could not load discussion.') }
  }
  return <div className="page-wrap space-y-5"><Heading kind="groups" title="Groups" description="Join department, club and interest communities." action="Create group" expanded={composing} onAction={() => setComposing(!composing)} />
    {composing && <form className="surface-card space-y-4 p-5" onSubmit={async e => { e.preventDefault(); const ok = await action('groups/', { name, description }); if (ok) { setComposing(false); setName(''); setDescription('') } }}>
      <h2 className="font-bold">Create a group</h2><Field label="Group name" value={name} onChange={e => setName(e.target.value)} required maxLength={120} />
      <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} required maxLength={3000} />
      <button className="btn-primary">Create group</button></form>}
    {notice && <p role="status" className="storage-note">{notice}</p>}<Feedback error={error} loading={loading} />
    {!loading && !error && !data.length && <div className="community-empty">
      <div className="empty-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></svg></div>
      <strong>No groups yet</strong><p>Start a space for a club, department or shared interest. Members can join and take part in discussions.</p>
      <button className="directory-action directory-action--primary" onClick={() => setComposing(true)}>Create a group</button>
    </div>}
    <div className="directory-grid">{data.map(group => <article key={group.id} className="surface-card editorial-card community-card group-entry"><div className="group-symbol" aria-hidden="true">{group.name?.charAt(0) || "G"}</div><h2 className="font-bold">{group.name}</h2><p className="mt-1">{group.description}</p>
      <p className="meta-text">{group.member_count} members</p><div className="mt-3 flex gap-2">
        <button className="btn-secondary" onClick={() => action('groups/' + group.id + '/membership/', { action: group.joined ? 'leave' : 'join' })}>{group.joined ? 'Leave' : 'Join'}</button>
        <button className="btn-secondary" onClick={() => open(group.id)}>Discussion</button></div>
      {selected === group.id && <div className="mt-4 space-y-3">{posts.map(post => <p key={post.id}><strong>{post.author}</strong> · {post.content}</p>)}
        {group.joined && <form onSubmit={async e => { e.preventDefault(); await action('groups/' + group.id + '/posts/', { content: draft }); setDraft('') }}>
          <TextField label="Add to discussion" value={draft} onChange={e => setDraft(e.target.value)} required maxLength={5000} />
          <button className="btn-primary mt-2">Post</button></form>}</div>}
    </article>)}</div>
  </div>
}

export function EventsPage() {
  const { data, error, loading, reload } = useResource('events/')
  const [title, setTitle] = useState(''), [description, setDescription] = useState(''), [location, setLocation] = useState('')
  const [starts, setStarts] = useState(''), [notice, setNotice] = useState('')
  const [composing, setComposing] = useState(false)
  async function submit(event) {
    event.preventDefault()
    try {
      await communityRequest('events/', 'POST', { title, description, location, starts_at: new Date(starts).toISOString() })
      setTitle(''); setDescription(''); setLocation(''); setStarts(''); setComposing(false); setNotice('Event submitted for moderation.')
    } catch (err) { setNotice(err.message) }
  }
  async function register(row) {
    try { await communityRequest('events/' + row.id + '/registration/', 'POST', { action: row.registered ? 'cancel' : 'register' }); await reload() }
    catch (err) { setNotice(err.message) }
  }
  return <div className="page-wrap space-y-5"><Heading kind="events" title="Campus events" description="Discover workshops, seminars and campus gatherings." action="Submit event" expanded={composing} onAction={() => setComposing(!composing)} />
    {composing && <form onSubmit={submit} className="surface-card space-y-4 p-5"><h2 className="font-bold">Submit an event</h2>
      <Field label="Event title" value={title} onChange={e => setTitle(e.target.value)} required maxLength={255} />
      <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} required maxLength={5000} />
      <Field label="Location or meeting link" value={location} onChange={e => setLocation(e.target.value)} maxLength={255} />
      <Field label="Start date and time" type="datetime-local" value={starts} onChange={e => setStarts(e.target.value)} required />
      <button className="btn-primary">Submit event</button></form>}
    {notice && <p role="status" className="storage-note">{notice}</p>}<Feedback error={error} loading={loading} />
    {!loading && !data.length && <p className="surface-card editorial-card community-card">No approved events yet.</p>}
    {data.map(row => <article key={row.id} className="surface-card editorial-card community-card event-entry"><div className="event-date"><strong>{new Date(row.starts_at).getDate()}</strong><span>{new Date(row.starts_at).toLocaleDateString(undefined, { month: "short" })}</span></div><p className="page-eyebrow">{new Date(row.starts_at).toLocaleString()}</p>
      <h2 className="font-bold">{row.title}</h2><p>{row.description}</p><p className="meta-text">{row.location} · {row.attendee_count} attending</p>
      <button className="btn-secondary mt-3" onClick={() => register(row)}>{row.registered ? 'Cancel registration' : 'Register'}</button></article>)}
  </div>
}

export { default as SettingsPage } from './SettingsPanel'
