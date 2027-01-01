import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import CommunityHeader from '../../components/ui/CommunityHeader'
import ProfileIdentity from '../../components/ui/ProfileIdentity'
import { getMyProfile, getPeople, getPublicProfile } from '../../services/auth'
import { communityRequest } from '../../services/community'

export default function MentorshipDirectory() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const mentor = params.get('mentor')
  const [viewer, setViewer] = useState(null)
  const [selected, setSelected] = useState(null)
  const [mentors, setMentors] = useState([])
  const [requests, setRequests] = useState([])
  const [goal, setGoal] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [me, alumni, faculty, rows] = await Promise.all([
        getMyProfile(), getPeople({ user_type: 'alumni' }), getPeople({ user_type: 'faculty' }),
        communityRequest('mentorship/')
      ])
      setViewer(me)
      setMentors([...alumni, ...faculty].filter(p => p.verification_status === 'verified'))
      setRequests(rows)
    } catch { setError('Unable to load mentorship. Please try again.') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer) }, [load])
  useEffect(() => {
    let active = true
    if (mentor && /^\d+$/.test(mentor)) getPublicProfile(mentor).then(p => { if (active) setSelected(p) }).catch(() => { if (active) setSelected(null) })
    return () => { active = false }
  }, [mentor])
  function choose(id) {
    setGoal(''); setNotice(''); setSelected(null)
    setParams({ mentor: String(id) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function request(event) {
    event.preventDefault(); setBusy(true); setNotice('')
    try {
      await communityRequest('mentorship/', 'POST', { mentor_id: Number(mentor), goal })
      setGoal(''); setParams({}); setNotice('Mentorship request sent.'); await load()
    } catch (err) { setNotice(err.message || 'Could not send request.') }
    finally { setBusy(false) }
  }
  async function act(id, status) {
    setBusy(true); setNotice('')
    try { await communityRequest('mentorship/' + id + '/', 'PATCH', { status }); setNotice('Request updated.'); await load() }
    catch (err) { setNotice(err.message || 'Could not update request.') }
    finally { setBusy(false) }
  }
  return <div className="page-wrap space-y-5">
    <CommunityHeader kind="mentor" title="Mentorship" description="Find guidance from verified alumni and faculty, and manage your requests." />
    {notice && <p role="status" className="storage-note">{notice}</p>}
    {error && <div role="alert" className="storage-note">{error} <button className="directory-action" onClick={load}>Try again</button></div>}
    {mentor && selected && String(selected.user_id) === mentor && viewer?.user_type === 'student' && ['alumni', 'faculty'].includes(selected.user_type) &&
      <form className="surface-card space-y-4 p-5" onSubmit={request}>
        <h2 className="section-heading">Request mentorship from {selected.username}</h2>
        <label className="block"><span className="field-label">What would you like to work on?</span>
          <textarea className="field-control" rows={4} value={goal} onChange={e => setGoal(e.target.value)} required maxLength={2000} />
        </label>
        <div className="flex flex-wrap gap-2"><button disabled={busy} className="btn-primary">Send request</button>
          <button type="button" className="btn-secondary" onClick={() => setParams({})}>Cancel</button></div>
      </form>}
    <section><div className="directory-section-heading"><h2>My requests</h2></div>
      {loading ? <p role="status">Loading requests…</p> : !error && !requests.length ?
        <div className="community-empty"><strong>No mentorship requests yet</strong><p>Requests you send or receive will appear here.</p></div> :
        <div className="community-stream">{requests.map(row => <article key={row.id} className="community-card">
          <span className="type-pill">{row.status}</span><h3 className="mt-3 font-bold">{row.is_mentor ? row.requester : row.mentor}</h3><p>{row.goal}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {row.status === 'pending' && row.is_mentor && <><button disabled={busy} className="btn-primary" onClick={() => act(row.id, 'accepted')}>Accept</button><button disabled={busy} className="btn-secondary" onClick={() => act(row.id, 'declined')}>Decline</button></>}
            {['pending','accepted'].includes(row.status) && <button disabled={busy} className="btn-secondary" onClick={() => act(row.id, 'closed')}>Close request</button>}
          </div>
        </article>)}</div>}
    </section>
    <section><div className="directory-section-heading"><h2>Discover mentors</h2></div>
      {loading ? <p role="status">Loading mentors…</p> : !error && !mentors.length ?
        <div className="community-empty"><strong>No verified mentors available yet</strong><p>Alumni and faculty profiles will appear here when available.</p><Link className="directory-action" to="/connect">Explore people</Link></div> :
        <div className="directory-grid">{mentors.map(person => <article key={person.user_id} className="directory-card people-card">
          <ProfileIdentity person={person} onOpen={() => navigate('/connect/people/' + person.user_id)} />
          <div className="directory-card__actions"><Link className="directory-action" to={'/connect/people/' + person.user_id}>View profile</Link>
            {viewer?.user_type === 'student' && <button className="directory-action directory-action--primary" onClick={() => choose(person.user_id)}>Request</button>}</div>
        </article>)}</div>}
    </section>
  </div>
}
