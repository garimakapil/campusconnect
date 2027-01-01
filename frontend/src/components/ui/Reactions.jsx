import { useEffect, useState } from 'react'
import { communityRequest } from '../../services/community'

const values = ['helpful', 'like', 'insightful']
export default function Reactions({ kind, id }) {
  const [state, setState] = useState({ counts: {}, mine: null })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const query = new URLSearchParams({ kind, object_id: id })
  useEffect(() => {
    let active = true
    communityRequest('reactions/?' + new URLSearchParams({ kind, object_id: id }))
      .then(data => { if (active) setState(data) }).catch(() => {})
    return () => { active = false }
  }, [kind, id])
  async function react(value) {
    setBusy(true); setError('')
    try {
      await communityRequest('reactions/', 'POST', { kind, object_id: id, value: state.mine === value ? null : value })
      setState(await communityRequest('reactions/?' + query))
    } catch { setError('Could not update reaction.') }
    finally { setBusy(false) }
  }
  return <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Reactions">
    {values.map(value => <button key={value} type="button" disabled={busy} aria-pressed={state.mine === value}
      className={'save-button ' + (state.mine === value ? 'is-saved' : '')} onClick={() => react(value)}>
      {value[0].toUpperCase() + value.slice(1)} {state.counts[value] || 0}
    </button>)}
    {error && <span role="alert">{error}</span>}
  </div>
}
