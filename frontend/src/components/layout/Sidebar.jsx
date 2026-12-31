import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { getManagementAccess, getUnreadNotificationCount } from '../../services/auth'
import Icon from '../ui/Icon'

const groups = [
  { label: 'Community', items: [['Home', '/', 'home'], ['Explore', '/explore', 'explore'], ['Ask', '/ask', 'ask'], ['Share', '/share', 'share'], ['Opportunities', '/opportunities', 'opportunities'], ['Connect', '/connect', 'connect']] },
  { label: 'Communication', items: [['Messages', '/messages', 'messages'], ['Notifications', '/notifications', 'notifications']] },
  { label: 'Account', items: [['My Profile', '/profile', 'profile']] },
]

export default function Sidebar({ profile }) {
  const [unread, setUnread] = useState(0)
  const [access, setAccess] = useState({})
  const [more, setMore] = useState(false)
  useEffect(() => {
    let alive = true
    const load = () => getUnreadNotificationCount().then(data => { if (alive) setUnread(data.count || 0) }).catch(() => {})
    load()
    getManagementAccess().then(data => { if (alive) setAccess(data) }).catch(() => {})
    const timer = window.setInterval(load, 30000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [])
  const admin = [...(access.is_staff ? [['Moderation', '/moderation', 'moderation']] : []), ...(access.is_superuser ? [['Owner Controls', '/owner', 'owner']] : [])]
  const navItem = ([label, path, icon]) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setMore(false)} className={({ isActive }) => 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ' + (isActive ? 'bg-[#234d3b] text-white' : 'text-[#58685e] hover:bg-[#e8eee6] hover:text-[#234d3b]')}>
    <Icon name={icon} size={19} /><span className="flex-1">{label}</span>
    {path === '/notifications' && unread > 0 && <span className="rounded-full bg-[#ead4c9] px-2 py-0.5 text-xs text-[#73412d]">{unread > 99 ? '99+' : unread}</span>}
  </NavLink>
  return <>
    <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col border-r border-[#e0e5dc] bg-[#fffefa] px-5 py-6 md:flex">
      <div className="mb-7 flex items-center gap-3">
        <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#234d3b] text-xl font-bold text-white">C<span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-[#c97b5b]" /></span>
        <div><p className="text-lg font-bold tracking-tight text-[#20362a]">CampusConnect</p><p className="text-[11px] text-[#68746b]">Campus community</p></div>
      </div>
      <nav aria-label="Main navigation" className="cc-sidebar-nav flex-1 space-y-5 overflow-y-auto">
        {groups.map(group => <div key={group.label} className="space-y-1"><p className="px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#69776c]">{group.label}</p>{group.items.map(navItem)}</div>)}
        {admin.length > 0 && <div className="space-y-1"><p className="px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#69776c]">Management</p>{admin.map(navItem)}</div>}
      </nav>
      <NavLink to="/profile" className="mt-4 flex items-center gap-3 rounded-xl border border-[#e1e6de] bg-[#f4f6f0] p-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dbe8dc] font-bold text-[#234d3b]">{(profile?.username || 'U').slice(0, 1).toUpperCase()}</span>
        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-[#263b2d]">{profile?.username || 'My profile'}</span><span className="block text-xs capitalize text-[#647267]">{profile?.user_type || 'Campus member'}</span></span>
      </NavLink>
    </aside>
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dce4da] bg-[#fffefa] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden">
      {more && <div className="absolute bottom-full right-2 mb-2 w-56 space-y-1 rounded-2xl border border-[#dce4da] bg-white p-3 shadow-lg">
        {[['Ask', '/ask', 'ask'], ['Share', '/share', 'share'], ['Opportunities', '/opportunities', 'opportunities'], ['Connect', '/connect', 'connect'], ['Notifications', '/notifications', 'notifications'], ['My Profile', '/profile', 'profile'], ...admin].map(navItem)}
      </div>}
      <div className="grid grid-cols-5">
        {[['Home', '/', 'home'], ['Explore', '/explore', 'explore'], ['Share', '/share', 'share'], ['Messages', '/messages', 'messages']].map(([label, path, icon]) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setMore(false)} className={({ isActive }) => 'flex flex-col items-center gap-1 rounded-lg py-1 text-[11px] font-semibold ' + (isActive ? 'text-[#234d3b]' : 'text-[#69776c]')}><Icon name={icon} /><span>{label}</span></NavLink>)}
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex flex-col items-center gap-1 rounded-lg py-1 text-[11px] font-semibold text-[#58685e]"><Icon name="more" />More</button>
      </div>
    </nav>
  </>
}
