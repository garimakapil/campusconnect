import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { getManagementAccess, getUnreadNotificationCount } from '../../services/auth'

const navigation = [
  { name: 'Home', path: '/', icon: 'home' },
  { name: 'Ask', path: '/ask', icon: 'ask' },
  { name: 'Share', path: '/share', icon: 'share' },
  { name: 'Opportunities', path: '/opportunities', icon: 'opportunities' },
  { name: 'Connect', path: '/connect', icon: 'connect' },
  { name: 'Messages', path: '/messages', icon: 'messages' },
  { name: 'Notifications', path: '/notifications', icon: 'notifications' },
  { name: 'Explore', path: '/explore', icon: 'explore' },
  { name: 'My Profile', path: '/profile', icon: 'profile' },
]

function NavigationIcon({ name }) {
  const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'home') return <svg {...base}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z" /></svg>
  if (name === 'ask') return <svg {...base}><path d="M9.5 9a2.6 2.6 0 1 1 4.7 1.5c-.8 1-2.2 1.4-2.2 3" /><path d="M12 17.5h.01M4 4h16v16H4z" /></svg>
  if (name === 'share') return <svg {...base}><path d="M12 16V4m0 0L7 9m5-5 5 5" /><path d="M5 13v7h14v-7" /></svg>
  if (name === 'opportunities') return <svg {...base}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18m-11 0v2h4v-2" /></svg>
  if (name === 'connect') return <svg {...base}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20a6 6 0 0 1 12 0m1-3a4 4 0 0 1 5 3" /></svg>
  if (name === 'messages') return <svg {...base}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5a7.5 7.5 0 1 1 17-3Z" /><path d="M7 11h7M7 14h5" /></svg>
  if (name === 'notifications') return <svg {...base}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
  if (name === 'explore') return <svg {...base}><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5M13.5 7.5l-2 5-5 2 2-5 5-2Z" /></svg>
  if (name === 'moderation') return <svg {...base}><path d="m12 3 8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z" /><path d="m8 12 2.5 2.5L16 9" /></svg>
  if (name === 'owner') return <svg {...base}><path d="M4 20h16M6 20V8h12v12M9 8V4h6v4M9 12h6M9 16h6" /></svg>
  return <svg {...base}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
}

function Sidebar() {
  const [unreadCount, setUnreadCount] = useState(0)
  const [access, setAccess] = useState({ is_staff: false, is_superuser: false })

  useEffect(() => {
    let alive = true
    async function loadCount() {
      try {
        const data = await getUnreadNotificationCount()
        if (alive) setUnreadCount(data.count || 0)
      } catch {
        if (alive) setUnreadCount(0)
      }
    }
    async function loadAccess() {
      try {
        const data = await getManagementAccess()
        if (alive) setAccess(data)
      } catch {
        if (alive) setAccess({ is_staff: false, is_superuser: false })
      }
    }
    loadCount()
    loadAccess()
    const timer = window.setInterval(loadCount, 30000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [])

  const items = [...navigation]
  if (access.is_staff) items.push({ name: 'Moderation', path: '/moderation', icon: 'moderation' })
  if (access.is_superuser) items.push({ name: 'Owner Controls', path: '/owner', icon: 'owner' })

  return (
    <aside className="sticky top-0 z-30 flex w-full shrink-0 flex-col border-b border-[#e5e8e0] bg-[#fffefa] px-4 pb-2 pt-3 md:h-screen md:w-[268px] md:border-b-0 md:border-r md:px-5 md:py-6">
      <div className="flex shrink-0 items-center gap-3 md:mb-9">
        <span aria-hidden="true" className="relative flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#234d3b] text-lg font-bold tracking-tight text-white shadow-sm">C<span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#fffefa] bg-[#c97b5b]" /></span>
        <div><h1 className="text-[17px] font-bold tracking-[-0.03em] text-[#20362a] md:text-lg">CampusConnect</h1><p className="mt-0.5 text-[11px] font-medium tracking-wide text-[#879087]">CAMPUS COMMUNITY</p></div>
      </div>
      <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a0a79f] md:block">Workspace</p>
      <nav aria-label="Main navigation" className="cc-sidebar-nav mt-2 flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5 md:mt-0 md:flex-1 md:flex-col md:items-stretch md:gap-1 md:overflow-x-hidden md:overflow-y-auto">
        {items.map((item) => (
          <NavLink key={item.path} to={item.path} end={item.path === '/'} title={item.name} aria-label={item.name} className={({ isActive }) => 'group relative flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[11px] font-semibold transition md:w-full md:gap-3 md:px-3.5 md:py-3 md:text-[13px] ' + (isActive ? 'bg-[#234d3b] text-white shadow-sm shadow-[#234d3b]/15' : 'text-[#68746b] hover:bg-[#f0f3ee] hover:text-[#234d3b]')}>
            <span className="flex h-5 w-5 items-center justify-center"><NavigationIcon name={item.icon} /></span>
            <span className="md:flex-1">{item.name}</span>
            {item.path === '/notifications' && unreadCount > 0 && <span aria-label={`${unreadCount} unread notifications`} className="rounded-full bg-[#ead4c9] px-1.5 py-0.5 text-[9px] font-bold text-[#73412d] md:px-2 md:text-[10px]">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto hidden border-t border-[#e8eae4] pt-4 md:block">
        <div className="flex items-center gap-3 rounded-xl bg-[#f5f5f0] p-3">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e3e9df] text-[#49644e]"><NavigationIcon name="profile" /></span>
          <div><p className="text-xs font-semibold text-[#34473a]">Your community</p><p className="mt-0.5 text-[10px] text-[#8a938a]">CampusConnect</p></div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
