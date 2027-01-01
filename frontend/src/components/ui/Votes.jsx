import { useEffect, useState } from 'react'
import { communityRequest } from '../../services/community'

export default function Votes({ kind, id }) {
  const [state, setState] = useState({ up: 0, down: 0, mine: null })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const query = new URLSearchParams({ kind, object_id: id }).toString()
  useEffect(() => {
    let active = true
    communityRequest('votes/?' + query).then(data => { if (active) setState(data) }).catch(() => {})
    return () => { active = false }
  }, [query])
  async function vote(direction) {
    setBusy(true); setError('')
    try {
      await communityRequest('votes/', 'POST', { kind, object_id: id, direction: state.mine === direction ? null : direction })
      setState(await communityRequest('votes/?' + query))
    } catch { setError('Could not update vote.') }
    finally { setBusy(false) }
  }
  return <div className="mt-3 flex flex-wrap gap-2" aria-label="Discussion votes">
    {[[1, 'Upvote', state.up], [-1, 'Downvote', state.down]].map(([value, label, count]) =>
      <button key={value} type="button" disabled={busy} aria-pressed={state.mine === value}
        className={'save-button ' + (state.mine === value ? 'is-saved' : '')} onClick={() => vote(value)}>{label} {count}</button>)}
    {error && <span role="alert">{error}</span>}
  </div>
}
