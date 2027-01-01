import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getMyProfile, logout } from '../../services/auth'
import Sidebar from './Sidebar'
import Icon from '../ui/Icon'
import PosterPopup from '../ui/PosterPopup'
import ThemeController from '../ui/ThemeController'

const titles = { ask: 'Questions', share: 'Community posts', opportunities: 'Opportunities', connect: 'People', messages: 'Messages', notifications: 'Notifications', profile: 'My profile', explore: 'Explore', saved: 'Saved items', mentorship: 'Mentorship', groups: 'Groups', events: 'Events', settings: 'Settings', moderation: 'Moderation', owner: 'Owner controls' }

export default function AppLayout() {
  const [profile, setProfile] = useState(null)
  const [query, setQuery] = useState('')
  const [menuPath, setMenuPath] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()
  const menu = menuPath === location.pathname
  const title = titles[location.pathname.split('/')[1]] || 'Dashboard'
  useEffect(() => {
    let alive = true
    getMyProfile().then(data => { if (alive) setProfile(data) }).catch(() => {})
    return () => { alive = false }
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
      <header className="app-header">
        <div className="header-context"><span className="header-dot" /> <span>Campus</span><span className="header-slash">/</span><strong>{title}</strong></div>
        <form onSubmit={search} role="search" className="header-search">
          <button type="submit" aria-label="Search"><Icon name="explore" size={19} /></button>
          <input aria-label="Search campus" placeholder="Search campus" value={query} onChange={e => setQuery(e.target.value)} />
        </form>
        <Link to="/notifications" aria-label="Notifications" className="header-icon"><Icon name="notifications" /></Link>
        <div className="relative">
          <button type="button" aria-label="Account menu" aria-expanded={menu} onClick={() => setMenuPath(menu ? null : location.pathname)} className="account-trigger">{profile?.username ? profile.username[0].toUpperCase() : <Icon name="profile" />}</button>
          {menu && <div className="account-menu">
            <Link to="/profile" onClick={() => setMenuPath(null)}>My profile</Link>
            <Link to="/saved" onClick={() => setMenuPath(null)}>Saved items</Link>
            <button type="button" onClick={signOut}>Log out</button>
          </div>}
        </div>
      </header>
      <main className="app-main"><Outlet context={{ profile, setProfile }} /></main>
    </div>
  </div>
}
