import { useCallback, useEffect, useState } from 'react'
import { getOwnerSummary, getOwnerUsers, updateOwnerUser } from '../../services/auth'

function OwnerPage() {
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')

  const load = useCallback(async (search = query) => {
    try {
      const [stats, list] = await Promise.all([getOwnerSummary(), getOwnerUsers(search)])
      setSummary(stats)
      setUsers(list)
      setError('')
    } catch (err) {
      setError(err.message || 'Owner controls are unavailable.')
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    const timer = window.setTimeout(() => load(query), 180)
    return () => window.clearTimeout(timer)
  }, [load, query])

  async function act(user, action) {
    setBusyId(user.id)
    setError('')
    setNotice('')
    try {
      await updateOwnerUser(user.id, action)
      setNotice(action === 'verify' ? `${user.username} has been verified.` : action === 'reject' ? `Verification for ${user.username} was rejected.` : `Account ${action === 'deactivate' ? 'disabled' : 'activated'}.`)
      await load(query)
    } catch (err) {
      setError(err.message || 'Could not update this account.')
    } finally {
      setBusyId(null)
    }
  }

  const cards = summary ? [
    ['Total accounts', summary.users],
    ['Pending verification', summary.pending_verifications],
    ['Active accounts', summary.active_users],
    ['Staff accounts', summary.staff_users],
  ] : []

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="page-eyebrow">Owner workspace</p>
        <h1 className="page-title">Owner controls</h1>
        <p className="page-description">Manage account verification and access for CampusConnect.</p>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={label} className="surface-card p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          </article>
        ))}
      </div>

      <section className="surface-card overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Accounts</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Verification and account access actions are recorded directly on the account.</p>
          </div>
          <label className="sr-only" htmlFor="owner-user-search">Search accounts</label>
          <input id="owner-user-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search username or email" className="field-control w-full sm:max-w-xs" />
        </header>

        {loading ? (
          <div role="status" className="p-10 text-center text-sm text-slate-500">Loading accounts...</div>
        ) : users.length ? (
          <div className="divide-y divide-slate-100">
            {users.map((user) => (
              <article key={user.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{user.username}</h3>
                    {user.is_superuser && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-700">Owner</span>}
                    <span className={'rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ' + (user.verification_status === 'verified' ? 'bg-emerald-50 text-emerald-700' : user.verification_status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>{user.verification_status}</span>
                    <span className={'rounded-full px-2 py-0.5 text-[10px] font-semibold ' + (user.is_active ? 'bg-slate-100 text-slate-600' : 'bg-rose-50 text-rose-700')}>{user.is_active ? 'Active' : 'Disabled'}</span>
                  </div>
                  <p className="mt-1 break-all text-xs text-slate-500">{user.email} <span aria-hidden="true">·</span> {user.user_type}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {user.verification_status !== 'verified' && <button disabled={busyId === user.id} onClick={() => act(user, 'verify')} className="btn-primary min-h-10 px-3 py-2 text-xs">{busyId === user.id ? 'Updating...' : 'Verify'}</button>}
                  {user.verification_status === 'pending' && <button disabled={busyId === user.id} onClick={() => act(user, 'reject')} className="min-h-10 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50">Reject</button>}
                  {!user.is_superuser && <button disabled={busyId === user.id} onClick={() => act(user, user.is_active ? 'deactivate' : 'activate')} className={'min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ' + (user.is_active ? 'border-slate-200 text-slate-600 hover:bg-slate-50' : 'border-blue-200 text-blue-700 hover:bg-blue-50')}>{busyId === user.id ? 'Updating...' : user.is_active ? 'Disable account' : 'Activate account'}</button>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-10 text-center text-sm text-slate-500">No accounts match this search.</div>
        )}
      </section>
    </section>
  )
}

export default OwnerPage
