import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { getManagementAccess, getUnreadNotificationCount } from '../../services/auth'
import Icon from '../ui/Icon'
import { CampusMark } from '../ui/CampusArt'

const groups = [
  { label: 'Workspace', items: [['Home', '/', 'home'], ['Explore', '/explore', 'explore'], ['Saved items', '/saved', 'bookmark']] },
  { label: 'Community', items: [['Ask', '/ask', 'ask'], ['Share', '/share', 'share'], ['Opportunities', '/opportunities', 'opportunities'], ['Connect', '/connect', 'connect'], ['Mentorship', '/mentorship', 'mentorship'], ['Groups', '/groups', 'connect'], ['Events', '/events', 'calendar']] },
  { label: 'Communication', items: [['Messages', '/messages', 'messages'], ['Notifications', '/notifications', 'notifications']] },
  { label: 'Account', items: [['Settings', '/settings', 'settings']] },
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
  const navItem = ([label, path, icon]) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setMore(false)} className={({ isActive }) => 'nav-item ' + (isActive ? 'active' : '')}>
    <Icon name={icon} size={19} /><span className="flex-1">{label}</span>
    {path === '/notifications' && unread > 0 && <span className="nav-count">{unread > 99 ? '99+' : unread}</span>}
  </NavLink>
  return <>
    <aside className="desktop-sidebar">
      <NavLink to="/" className="brand-lockup"><CampusMark size={44} /><span><strong>CampusConnect</strong><small>Campus community</small></span></NavLink>
      <nav aria-label="Main navigation" className="cc-sidebar-nav flex-1 space-y-5 overflow-y-auto">
        {groups.map(group => <div key={group.label} className="space-y-1"><p className="nav-label">{group.label}</p>{group.items.map(navItem)}</div>)}
        {admin.length > 0 && <div className="space-y-1"><p className="nav-label">Management</p>{admin.map(navItem)}</div>}
      </nav>
      <NavLink to="/profile" className="sidebar-profile"><span className="person-avatar">{(profile?.username || 'U')[0].toUpperCase()}</span>
        <span className="min-w-0"><strong>{profile?.username || 'My profile'}</strong><small>{profile?.user_type || 'Campus member'}</small></span><span className="profile-chevron">›</span>
      </NavLink>
    </aside>
    <nav aria-label="Mobile navigation" className="mobile-nav">
      {more && <div className="mobile-more">{[['Ask', '/ask', 'ask'], ['Opportunities', '/opportunities', 'opportunities'], ['Connect', '/connect', 'connect'], ['Mentorship', '/mentorship', 'mentorship'], ['Groups', '/groups', 'connect'], ['Events', '/events', 'calendar'], ['Saved items', '/saved', 'bookmark'], ['Notifications', '/notifications', 'notifications'], ['My Profile', '/profile', 'profile'], ['Settings', '/settings', 'settings'], ...admin].map(navItem)}</div>}
      <div className="grid grid-cols-5">
        {[['Home', '/', 'home'], ['Explore', '/explore', 'explore'], ['Share', '/share', 'share'], ['Messages', '/messages', 'messages']].map(([label, path, icon]) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setMore(false)} className={({ isActive }) => 'mobile-item ' + (isActive ? 'active' : '')}><Icon name={icon} /><span>{label}</span></NavLink>)}
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="mobile-item"><Icon name="more" /><span>More</span></button>
      </div>
    </nav>
  </>
}
