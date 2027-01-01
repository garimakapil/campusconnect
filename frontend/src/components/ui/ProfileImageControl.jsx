import { useRef, useState } from 'react'

export default function ProfileImageControl({ field, value, onSave, children }) {
  const input = useRef(null)
  const dialog = useRef(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const cover = field === 'cover_data'
  const title = cover ? 'Header image' : 'Profile picture'
  function preview() { setMessage(''); dialog.current?.showModal() }
  function choose() { input.current?.click() }
  async function upload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setMessage('Choose a JPEG, PNG or WebP under 2 MB.')
      event.target.value = ''
      return
    }
    setBusy(true); setMessage('')
    try {
      const image = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      await onSave(field, image)
      setMessage('Image saved.')
    } catch (err) { setMessage(err.message || 'Unable to save image.') }
    finally { setBusy(false); event.target.value = '' }
  }
  return <div className={cover ? 'cover-image-control' : 'avatar-image-control'}>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} hidden />
    <button type="button" className="image-preview-trigger" aria-label={'Expand ' + title} onClick={preview}>{children}</button>
    <dialog ref={dialog} className="profile-image-dialog" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <div className="profile-image-dialog__body">
        <header><strong>{title}</strong><button type="button" onClick={() => dialog.current?.close()} aria-label="Close preview">×</button></header>
        <div className="profile-image-dialog__preview">{value ? <img src={value} alt={title} /> : children}</div>
        <button type="button" className="btn-primary" disabled={busy} onClick={choose}>{busy ? 'Saving…' : value ? 'Change photo' : 'Add photo'}</button>
        {message && <p role="status">{message}</p>}
      </div>
    </dialog>
    {message && <p role="status" className="image-control-message">{message}</p>}
  </div>
}
