import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getMyProfile, logout, getUnreadNotificationCount, getManagementAccess } from '../../services/auth'
import Sidebar from './Sidebar'
import Icon from '../ui/Icon'
import PosterPopup from '../ui/PosterPopup'
import ThemeController from '../ui/ThemeController'
import NotificationsPanel from '../../pages/notifications/NotificationsPage'
import { CampusMark } from '../ui/CampusArt'

const topLinks = [['Home', '/', 'home'], ['Network', '/connect', 'connect'], ['Opportunities', '/opportunities', 'opportunities'], ['Messages', '/messages', 'messages']]
const communityLinks = [['Explore', '/explore'], ['Ask', '/ask'], ['Share', '/share'], ['Groups', '/groups'], ['Mentorship', '/mentorship'], ['Events', '/events'], ['Settings', '/settings']]

export default function AppLayout() {
  const [profile, setProfile] = useState(null)
  const [query, setQuery] = useState('')
  const [menuPath, setMenuPath] = useState(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [communityOpen, setCommunityOpen] = useState(false)
  const [access, setAccess] = useState({})
  const navigate = useNavigate()
  const location = useLocation()
  const menu = menuPath === location.pathname
  useEffect(() => {
    let alive = true
    getMyProfile().then(data => { if (alive) setProfile(data) }).catch(() => {})
    getManagementAccess().then(data => { if (alive) setAccess(data) }).catch(() => {})
    return () => { alive = false }
  }, [])
  useEffect(() => {
    let active = true
    const refresh = () => getUnreadNotificationCount().then(data => { if (active) setUnread(data.count || 0) }).catch(() => {})
    refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('campus-notifications-updated', refresh)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('campus-notifications-updated', refresh) }
  }, [])
  useEffect(() => {
    const close = () => setNotificationsOpen(false)
    window.addEventListener('popstate', close)
    return () => window.removeEventListener('popstate', close)
  }, [])
  function search(event) {
    event.preventDefault()
    navigate('/explore' + (query.trim() ? '?q=' + encodeURIComponent(query.trim()) : ''))
    setQuery('')
  }
  function signOut() { logout(); navigate('/login', { replace: true }) }
  return <div className="app-canvas flex min-h-screen">
    <ThemeController />
    <PosterPopup />
    <Sidebar profile={profile} />
    <div className="min-w-0 flex-1">
      <header className={location.pathname === '/' ? 'app-header home-header' : 'app-header'}>
        <Link to="/" className="top-brand" aria-label="CampusConnect home"><CampusMark size={36} /><strong>CampusConnect</strong></Link>
        <form onSubmit={search} role="search" className="header-search">
          <button type="submit" aria-label="Search"><Icon name="explore" size={19} /></button>
          <input aria-label="Search CampusConnect" placeholder="Search CampusConnect" value={query} onChange={e => setQuery(e.target.value)} />
        </form>
        <nav className="top-navigation" aria-label="Main navigation">
          {topLinks.map(([label, path, icon]) => <NavLink key={path} to={path} end={path === '/'}><Icon name={icon} size={21} /><span>{label}</span></NavLink>)}
          <button type="button" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(true)} className="top-notifications"><Icon name="notifications" size={21} />{unread > 0 && <span className="unread-dot" />}<span>Notifications</span></button>
          <div className="top-community">
            <button type="button" aria-expanded={communityOpen} onClick={() => setCommunityOpen(!communityOpen)}><Icon name="more" size={21} /><span>Community</span></button>
            {communityOpen && <div className="top-community-menu">{[
              ...communityLinks,
              ...(access.is_staff ? [['Moderation', '/moderation']] : []),
              ...(access.is_superuser ? [['Owner controls', '/owner']] : []),
            ].map(([label, path]) => <Link key={path} to={path} onClick={() => setCommunityOpen(false)}>{label}</Link>)}</div>}
          </div>
          <NavLink to="/saved"><Icon name="bookmark" size={21} /><span>Saved</span></NavLink>
          <div className="top-community top-profile">
            <button type="button" aria-label="Profile menu" aria-expanded={menu} className={location.pathname === '/profile' ? 'is-current' : ''} onClick={() => setMenuPath(menu ? null : location.pathname)}>
              <Icon name="profile" size={21} /><span>Profile</span>
            </button>
            {menu && <div className="top-community-menu">
              <Link to="/profile" onClick={() => setMenuPath(null)}>My profile</Link>
              <Link to="/settings" onClick={() => setMenuPath(null)}>Settings</Link>
              <button type="button" onClick={signOut}>Log out</button>
            </div>}
          </div>
        </nav>
        <div className="header-actions">
        <Link to="/saved" aria-label="Saved items" title="Saved items" className="header-icon"><Icon name="bookmark" /></Link>
        <button type="button" aria-label={unread ? 'Notifications, unread' : 'Notifications'} title="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(true)} className="header-icon notification-trigger"><Icon name="notifications" />{unread > 0 && <span className="unread-dot" />}</button>
        <div className="relative">
          <button type="button" aria-label="Account menu" aria-expanded={menu} onClick={() => setMenuPath(menu ? null : location.pathname)} className="account-trigger">{profile?.username ? profile.username[0].toUpperCase() : <Icon name="profile" />}</button>
          {menu && <div className="account-menu">
            <Link to="/profile" onClick={() => setMenuPath(null)}>My profile</Link>
            <button type="button" onClick={signOut}>Log out</button>
          </div>}
        </div>
        </div>
      </header>
      <main className="app-main"><Outlet context={{ profile, setProfile }} /></main>
    </div>
    {notificationsOpen && <NotificationsPanel onClose={() => { setNotificationsOpen(false); window.dispatchEvent(new Event('campus-notifications-updated')) }} />}
  </div>
}
