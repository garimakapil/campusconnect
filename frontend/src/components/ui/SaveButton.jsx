import { useState } from 'react'
import { setSavedItem, useReadingList } from '../../services/readingList'

export default function SaveButton({ username, item }) {
  const items = useReadingList(username)
  const saved = items.some(entry => entry.key === item.key)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function toggle() {
    setBusy(true); setError('')
    try { await setSavedItem(username, item, saved) }
    catch { setError('Could not update saved items.') }
    finally { setBusy(false) }
  }
  return <span className="inline-flex flex-col items-end">
    <button type="button" disabled={!username || busy} aria-pressed={saved} className={'save-button ' + (saved ? 'is-saved' : '')} onClick={toggle}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
      {saved ? 'Saved' : 'Save'}
    </button>
    {error && <small role="alert">{error}</small>}
  </span>
}
