import { useEffect, useState } from 'react'
import { authenticatedBlob } from '../../services/auth'

export default function PosterPreview({ id, title }) {
  const [open, setOpen] = useState(false)
  const [src, setSrc] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (!open) return
    let active = true, url = ''
    authenticatedBlob('/opportunities/' + id + '/poster/').then(blob => {
      if (active) { url = URL.createObjectURL(blob); setSrc(url) }
    }).catch(() => { if (active) setError('Poster unavailable.') })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [id, open])
  return <div className="mt-3"><button type="button" className="text-link" onClick={() => { setOpen(!open); setSrc(''); setError('') }}>{open ? 'Hide poster' : 'View poster'}</button>
    {open && (error ? <p role="alert">{error}</p> : src ? <img className="poster-preview" src={src} alt={'Poster for ' + title} /> : <p>Loading poster…</p>)}</div>
}
