import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../services/auth'

function Icon({ name = 'bell', size = 19 }) {
  const base = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'follow') return <svg {...base}><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20M19 8v6m-3-3h6" /></svg>
  if (String(name || '').startsWith('connection')) return <svg {...base}><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2.5 19a5.5 5.5 0 0 1 11 0m2-3a4 4 0 0 1 6 3" /></svg>
  if (name === 'message') return <svg {...base}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5a7.5 7.5 0 1 1 17-3Z" /><path d="M7 11h7M7 14h5" /></svg>
  if (name === 'answer' || name === 'answer_accepted') return <svg {...base}><path d="M4 5h16v12H9l-5 3V5Z" /><path d="m8 11 2.5 2.5L16 8" /></svg>
  if (name === 'comment') return <svg {...base}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5a7.5 7.5 0 1 1 17-3Z" /><path d="M8 11h8M8 14h5" /></svg>
  if (name === 'share') return <svg {...base}><path d="M12 16V3m0 0L7 8m5-5 5 5" /><path d="M5 13v7h14v-7" /></svg>
  if (name === 'check') return <svg {...base}><path d="m5 12 4 4L19 6" /></svg>
  if (name === 'bell') return <svg {...base}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
  return <svg {...base}><circle cx="12" cy="12" r="8" /></svg>
}

function timeLabel(value) {
  const date = new Date(value)
  const seconds = Math.max(0, Math.floor((Date.now() - date) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago'
  if (seconds < 604800) return Math.floor(seconds / 86400) + 'd ago'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

function NotificationsPage({ onClose }) {
  const navigate = useNavigate()
  const panel = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    panel.current?.querySelector('button')?.focus()
    const key = e => {
      if (e.key === 'Escape') onClose?.()
      if (e.key !== 'Tab') return
      const controls = [...(panel.current?.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]') || [])]
      if (!controls.length) return
      if (e.shiftKey && document.activeElement === controls[0]) { e.preventDefault(); controls.at(-1).focus() }
      else if (!e.shiftKey && document.activeElement === controls.at(-1)) { e.preventDefault(); controls[0].focus() }
    }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); previous?.focus?.() }
  }, [onClose])
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [markingAll, setMarkingAll] = useState(false)

  const load = useCallback(async (silent = false) => {
    try {
      const data = await getNotifications(filter === 'unread')
      setItems(data.results || [])
      setUnreadCount(data.unread_count || 0)
      setError('')
    } catch (err) {
      if (!silent) setError(err.message || 'Could not load notifications.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    const initialTimer = window.setTimeout(() => load(), 0)
    const timer = window.setInterval(() => load(true), 15000)
    return () => { window.clearTimeout(initialTimer); window.clearInterval(timer) }
  }, [load])

  async function openNotification(item) {
    if (!item.is_read) {
      try {
        await markNotificationRead(item.id)
        setItems((current) => current.map((notification) => notification.id === item.id ? { ...notification, is_read: true, read_at: new Date().toISOString() } : notification))
        setUnreadCount((count) => Math.max(0, count - 1))
      } catch (err) {
        setError(err.message || 'Could not update this notification.')
      }
    }
    const target = item.target_url && item.target_url.startsWith('/') && !item.target_url.startsWith('//') ? item.target_url : '/'
    onClose?.()
    navigate(target)
  }

  async function handleMarkAllRead() {
    setMarkingAll(true)
    setError('')
    try {
      await markAllNotificationsRead()
      setItems((current) => current.map((item) => ({ ...item, is_read: true, read_at: item.read_at || new Date().toISOString() })))
      setUnreadCount(0)
    } catch (err) {
      setError(err.message || 'Could not mark notifications as read.')
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.() }}>
    <section ref={panel} role="dialog" aria-modal="true" aria-label="Notifications" className="notification-panel">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7"><div><h2 className="panel-title">Notifications</h2><p className="mt-2 text-sm text-slate-500">{unreadCount ? unreadCount + ' unread notification' + (unreadCount === 1 ? '' : 's') : 'You are all caught up.'}</p></div><button onClick={handleMarkAllRead} disabled={!unreadCount || markingAll} className="btn-secondary"><Icon name="check" size={16} />{markingAll ? 'Updating...' : 'Mark all as read'}</button><button type="button" className="header-icon" aria-label="Close notifications" onClick={onClose}>×</button></header>
      <div role="group" aria-label="Filter notifications" className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 sm:px-7"><button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={'rounded-full px-4 py-2 text-sm font-semibold ' + (filter === 'all' ? 'bg-blue-700 text-white' : 'text-slate-500 hover:bg-slate-50')}>All</button><button type="button" aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')} className={'rounded-full px-4 py-2 text-sm font-semibold ' + (filter === 'unread' ? 'bg-blue-700 text-white' : 'text-slate-500 hover:bg-slate-50')}>Unread{unreadCount > 0 && <span className={'ml-2 rounded-full px-2 py-0.5 text-xs ' + (filter === 'unread' ? 'bg-white/15' : 'bg-blue-100')}>{unreadCount}</span>}</button></div>
      {error && <div role="alert" className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-7">{error}</div>}
      <div className="divide-y divide-slate-100">{loading ? <div className="space-y-3 p-6">{[0, 1, 2].map((index) => <div key={index} className="h-20 animate-pulse rounded-2xl bg-slate-100" />)}</div> : items.length ? items.map((item) => <button key={item.id} onClick={() => openNotification(item)} className={'flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-slate-50 sm:px-7 ' + (!item.is_read ? 'bg-blue-50/50' : 'bg-white')}><span className={'mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ' + (!item.is_read ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500')}><Icon name={item.notification_type} /></span><span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-4"><span className="text-sm font-semibold leading-6 text-slate-900">{item.text}</span><span className="shrink-0 pt-1 text-xs text-slate-400">{timeLabel(item.created_at)}</span></span>{item.actor_username && <span className="mt-1 block text-xs text-slate-500">From {item.actor_username}</span>}</span>{!item.is_read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-label="Unread" />}</button>) : <div className="px-6 py-16 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Icon name="bell" size={24} /></span><h2 className="mt-4 text-base font-semibold text-slate-900">{filter === 'unread' ? 'No unread notifications' : 'Nothing new right now'}</h2><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">When people connect with you or respond to your activity, you will see it here.</p></div>}</div>
    </section>
    </div>
  )
}

export default NotificationsPage
