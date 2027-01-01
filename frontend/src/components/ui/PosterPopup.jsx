import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { claimLatestPoster } from '../../services/community'
import { authenticatedBlob } from '../../services/auth'

export default function PosterPopup() {
  const [poster, setPoster] = useState(null)
  const [image, setImage] = useState('')
  const dialog = useRef(null)
  useEffect(() => {
    let active = true
    let url = ''
    claimLatestPoster().then(async result => {
      if (!active || !result?.poster) return
      const blob = await authenticatedBlob('/opportunities/' + result.poster.id + '/poster/')
      if (!active) return
      url = URL.createObjectURL(blob)
      setImage(url)
      setPoster(result.poster)
    }).catch(() => {})
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [])
  useEffect(() => {
    if (poster && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [poster])
  if (!poster) return null
  return <dialog ref={dialog} className="poster-dialog" onClose={() => setPoster(null)}>
    <div className="poster-dialog-head"><div><p className="page-eyebrow">Latest opportunity</p><h2>{poster.title}</h2></div>
      <button type="button" aria-label="Close poster" onClick={() => dialog.current?.close()}>×</button></div>
    <img src={image} alt={'Poster for ' + poster.title} />
    <div className="poster-dialog-actions"><button className="btn-secondary" onClick={() => dialog.current?.close()}>Dismiss</button>
      <Link className="btn-primary" to={'/opportunities#opportunity-' + poster.id} onClick={() => dialog.current?.close()}>View opportunity</Link></div>
  </dialog>
}
