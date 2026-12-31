import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { setSavedItem, useReadingList } from '../../services/readingList'
import SaveButton from '../../components/ui/SaveButton'

const stages = ['Saved', 'Applied', 'Interview', 'Selected', 'Closed']
export default function SavedPage() {
  const { profile } = useOutletContext() || {}
  const items = useReadingList(profile?.username)
  const [error, setError] = useState('')
  async function stage(item, value) {
    try { await setSavedItem(profile.username, item, false, value); setError('') }
    catch { setError('Could not update the application stage.') }
  }
  return <div className="page-wrap space-y-6">
    <header className="page-heading"><p className="page-eyebrow">Your workspace</p><h1 className="page-title">Saved for later</h1>
      <p className="page-description">Your saved items and application stages follow your account across devices.</p></header>
    {error && <p role="alert">{error}</p>}
    {!items.length && <div className="surface-card empty-panel"><h2>Nothing saved yet</h2><p>Save an activity or opportunity to find it here later.</p><Link to="/opportunities" className="btn-primary">Browse opportunities</Link></div>}
    <div className="grid gap-4 lg:grid-cols-2">{items.map(item => <article key={item.key} className="surface-card p-5">
      <div className="flex items-start justify-between gap-3"><span className="type-pill">{item.kind}</span><SaveButton username={profile?.username} item={item} /></div>
      <Link className="mt-4 block text-lg font-bold text-ink hover:underline" to={item.href}>{item.title}</Link>
      {item.kind === 'Opportunity' && <label className="mt-4 block text-sm font-semibold text-ink">Application stage
        <select className="field-control mt-2" value={item.stage} onChange={e => stage(item, e.target.value)}>
          {stages.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>}
    </article>)}</div>
  </div>
}
