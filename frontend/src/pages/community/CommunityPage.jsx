import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { communityRequest } from '../../services/community'
import { getPublicProfile } from '../../services/auth'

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
function Heading({ title, description }) {
  return <header className="page-heading"><p className="page-eyebrow">Campus community</p><h1 className="page-title">{title}</h1><p className="page-description">{description}</p></header>
}
function Feedback({ error, loading }) {
  return <>{error && <p role="alert" className="storage-note">{error}</p>}{loading && <p role="status">Loading…</p>}</>
}
function Field({ label, ...props }) {
  return <label className="block"><span className="field-label">{label}</span><input className="field-control" {...props} /></label>
}
function TextField({ label, ...props }) {
  return <label className="block"><span className="field-label">{label}</span><textarea className="field-control" rows={3} {...props} /></label>
}

export function MentorshipPage() {
  const [params] = useSearchParams()
  const mentor = params.get('mentor')
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [notice, setNotice] = useState('')
  const { data, error, loading, reload } = useResource('mentorship/')
  useEffect(() => {
    if (mentor && /^\d+$/.test(mentor)) getPublicProfile(mentor).then(p => setName(p.username)).catch(() => {})
  }, [mentor])
  async function request(event) {
    event.preventDefault()
    try { await communityRequest('mentorship/', 'POST', { mentor_id: Number(mentor), goal }); setGoal(''); setNotice('Mentorship request sent.'); await reload() }
    catch (err) { setNotice(err.message) }
  }
  async function act(id, status) {
    try { await communityRequest('mentorship/' + id + '/', 'PATCH', { status }); await reload(); setNotice('Request updated.') }
    catch (err) { setNotice(err.message) }
  }
  return <div className="page-wrap space-y-5"><Heading title="Mentorship" description="Set a goal with an alumni or faculty mentor and manage your requests." />
    {mentor && <form className="surface-card space-y-4 p-5" onSubmit={request}><h2 className="section-heading">Request {name || 'a mentor'}</h2>
      <TextField label="What would you like to work on?" value={goal} onChange={e => setGoal(e.target.value)} required maxLength={2000} />
      <button className="btn-primary">Send request</button></form>}
    <Link to="/connect" className="text-link">Find alumni and faculty →</Link>
    {notice && <p role="status" className="storage-note">{notice}</p>}<Feedback error={error} loading={loading} />
    {data.map(row => <article key={row.id} className="surface-card p-5"><span className="type-pill">{row.status}</span>
      <h2 className="mt-2 font-bold">{row.requester} → {row.mentor}</h2><p className="mt-2">{row.goal}</p>
      <div className="mt-3 flex flex-wrap gap-2">{row.status === 'pending' && row.is_mentor && <>
        <button className="btn-secondary" onClick={() => act(row.id, 'accepted')}>Accept</button>
        <button className="btn-secondary" onClick={() => act(row.id, 'declined')}>Decline</button></>}
        {['pending', 'accepted'].includes(row.status) && <button className="btn-secondary" onClick={() => act(row.id, 'closed')}>Close request</button>}</div>
    </article>)}
  </div>
}

export function GroupsPage() {
  const { data, error, loading, reload } = useResource('groups/')
  const [name, setName] = useState(''), [description, setDescription] = useState('')
  const [selected, setSelected] = useState(null), [posts, setPosts] = useState([]), [draft, setDraft] = useState('')
  const [notice, setNotice] = useState('')
  async function action(path, payload) {
    try { await communityRequest(path, 'POST', payload); setNotice('Updated.'); await reload()
      if (selected) setPosts(await communityRequest('groups/' + selected + '/posts/'))
    } catch (err) { setNotice(err.message) }
  }
  async function open(id) {
    setSelected(id); setPosts([])
    try { setPosts(await communityRequest('groups/' + id + '/posts/')) } catch { setNotice('Could not load discussion.') }
  }
  return <div className="page-wrap space-y-5"><Heading title="Groups" description="Join department, club and interest communities." />
    <form className="surface-card space-y-4 p-5" onSubmit={async e => { e.preventDefault(); await action('groups/', { name, description }); }}>
      <h2 className="font-bold">Create a group</h2><Field label="Group name" value={name} onChange={e => setName(e.target.value)} required maxLength={120} />
      <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} required maxLength={3000} />
      <button className="btn-primary">Create group</button></form>
    {notice && <p role="status" className="storage-note">{notice}</p>}<Feedback error={error} loading={loading} />
    {data.map(group => <article key={group.id} className="surface-card p-5"><h2 className="font-bold">{group.name}</h2><p className="mt-1">{group.description}</p>
      <p className="meta-text">{group.member_count} members</p><div className="mt-3 flex gap-2">
        <button className="btn-secondary" onClick={() => action('groups/' + group.id + '/membership/', { action: group.joined ? 'leave' : 'join' })}>{group.joined ? 'Leave' : 'Join'}</button>
        <button className="btn-secondary" onClick={() => open(group.id)}>Discussion</button></div>
      {selected === group.id && <div className="mt-4 space-y-3">{posts.map(post => <p key={post.id}><strong>{post.author}</strong> · {post.content}</p>)}
        {group.joined && <form onSubmit={async e => { e.preventDefault(); await action('groups/' + group.id + '/posts/', { content: draft }); setDraft('') }}>
          <TextField label="Add to discussion" value={draft} onChange={e => setDraft(e.target.value)} required maxLength={5000} />
          <button className="btn-primary mt-2">Post</button></form>}</div>}
    </article>)}
  </div>
}

export function EventsPage() {
  const { data, error, loading, reload } = useResource('events/')
  const [title, setTitle] = useState(''), [description, setDescription] = useState(''), [location, setLocation] = useState('')
  const [starts, setStarts] = useState(''), [notice, setNotice] = useState('')
  async function submit(event) {
    event.preventDefault()
    try {
      await communityRequest('events/', 'POST', { title, description, location, starts_at: new Date(starts).toISOString() })
      setTitle(''); setDescription(''); setLocation(''); setStarts(''); setNotice('Event submitted for moderation.')
    } catch (err) { setNotice(err.message) }
  }
  async function register(row) {
    try { await communityRequest('events/' + row.id + '/registration/', 'POST', { action: row.registered ? 'cancel' : 'register' }); await reload() }
    catch (err) { setNotice(err.message) }
  }
  return <div className="page-wrap space-y-5"><Heading title="Campus events" description="Discover workshops, seminars and campus gatherings." />
    <form onSubmit={submit} className="surface-card space-y-4 p-5"><h2 className="font-bold">Submit an event</h2>
      <Field label="Event title" value={title} onChange={e => setTitle(e.target.value)} required maxLength={255} />
      <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} required maxLength={5000} />
      <Field label="Location or meeting link" value={location} onChange={e => setLocation(e.target.value)} maxLength={255} />
      <Field label="Start date and time" type="datetime-local" value={starts} onChange={e => setStarts(e.target.value)} required />
      <button className="btn-primary">Submit event</button></form>
    {notice && <p role="status" className="storage-note">{notice}</p>}<Feedback error={error} loading={loading} />
    {!loading && !data.length && <p className="surface-card p-5">No approved events yet.</p>}
    {data.map(row => <article key={row.id} className="surface-card p-5"><p className="page-eyebrow">{new Date(row.starts_at).toLocaleString()}</p>
      <h2 className="font-bold">{row.title}</h2><p>{row.description}</p><p className="meta-text">{row.location} · {row.attendee_count} attending</p>
      <button className="btn-secondary mt-3" onClick={() => register(row)}>{row.registered ? 'Cancel registration' : 'Register'}</button></article>)}
  </div>
}

export function SettingsPage() {
  const [prefs, setPrefs] = useState(null), [notice, setNotice] = useState('')
  useEffect(() => { communityRequest('preferences/').then(setPrefs).catch(() => setNotice('Unable to load preferences.')) }, [])
  async function save(event) {
    event.preventDefault()
    try { const next = await communityRequest('preferences/', 'PATCH', prefs); setPrefs(next)
      window.dispatchEvent(new CustomEvent('campus-theme', { detail: next.theme })); setNotice('Preferences saved.') }
    catch { setNotice('Unable to save preferences.') }
  }
  return <div className="page-wrap space-y-5"><Heading title="Settings" description="Choose your appearance and notification preferences." />
    {prefs && <form onSubmit={save} className="surface-card space-y-4 p-5">
      <label className="block"><span className="field-label">Appearance</span><select className="field-control" value={prefs.theme} onChange={e => setPrefs({ ...prefs, theme: e.target.value })}>
        {['system', 'light', 'dark'].map(x => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></label>
      <label className="flex items-center gap-3"><input type="checkbox" checked={prefs.in_app} onChange={e => setPrefs({ ...prefs, in_app: e.target.checked })} /> In-app notifications</label>
      <label className="flex items-center gap-3"><input type="checkbox" checked={prefs.email_reminders} onChange={e => setPrefs({ ...prefs, email_reminders: e.target.checked })} /> Email reminders for saved opportunities</label>
      <button className="btn-primary">Save preferences</button></form>}
    {notice && <p role="status" className="storage-note">{notice}</p>}
  </div>
}
