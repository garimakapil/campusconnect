import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { getManagementAccess } from '../../services/auth'
import Icon from '../ui/Icon'
import { CampusMark } from '../ui/CampusArt'

const primary = [['Home', '/', 'home'], ['Explore', '/explore', 'explore'], ['Messages', '/messages', 'messages']]
const community = [['Ask', '/ask', 'ask'], ['Share', '/share', 'share'], ['Opportunities', '/opportunities', 'opportunities'], ['Connect', '/connect', 'connect'], ['Mentorship', '/mentorship', 'mentorship'], ['Groups', '/groups', 'connect'], ['Events', '/events', 'calendar']]
function NavItem({ item: [label, path, icon], onClick }) {
  return <NavLink to={path} end={path === '/'} onClick={onClick} className={({ isActive }) => 'nav-item ' + (isActive ? 'active' : '')}><Icon name={icon} size={20} /><span>{label}</span></NavLink>
}
export default function Sidebar({ profile }) {
  const [access, setAccess] = useState({})
  const [more, setMore] = useState(false)
  useEffect(() => {
    let active = true
    getManagementAccess().then(data => { if (active) setAccess(data) }).catch(() => {})
    return () => { active = false }
  }, [])
  const admin = [...(access.is_staff ? [['Moderation', '/moderation', 'moderation']] : []), ...(access.is_superuser ? [['Owner controls', '/owner', 'owner']] : [])]
  const account = [['Settings', '/settings', 'settings']]
  const close = () => setMore(false)
  return <>
    <aside className="desktop-sidebar">
      <NavLink to="/" className="brand-lockup"><CampusMark size={42} /><span><strong>CampusConnect</strong><small>Community network</small></span></NavLink>
      <nav aria-label="Main navigation" className="cc-sidebar-nav">
        <div className="nav-section">{primary.map(item => <NavItem key={item[1]} item={item} />)}</div>
        <div className="nav-section"><p className="nav-label">Community</p>{community.map(item => <NavItem key={item[1]} item={item} />)}</div>
        <div className="nav-section"><p className="nav-label">Account</p>{account.map(item => <NavItem key={item[1]} item={item} />)}</div>
        {!!admin.length && <div className="nav-section"><p className="nav-label">Management</p>{admin.map(item => <NavItem key={item[1]} item={item} />)}</div>}
      </nav>
      <NavLink to="/profile" className="sidebar-profile"><span className="person-avatar">{(profile?.username || 'U')[0].toUpperCase()}</span><span className="min-w-0"><strong>{profile?.username || 'My profile'}</strong><small>{profile?.user_type || 'Campus member'}</small></span><span className="profile-chevron">›</span></NavLink>
    </aside>
    <nav aria-label="Mobile navigation" className="mobile-nav">
      {more && <div className="mobile-more">{[...community.filter(item => item[1] !== '/share'), ['My profile', '/profile', 'profile'], ...account, ...admin].map(item => <NavItem key={item[1]} item={item} onClick={close} />)}</div>}
      <div className="grid grid-cols-5">{[primary[0], primary[1], community[1], primary[2]].map(([label, path, icon]) => <NavLink key={path} to={path} end={path === '/'} onClick={close} className={({ isActive }) => 'mobile-item ' + (isActive ? 'active' : '')}><Icon name={icon} /><span>{label}</span></NavLink>)}
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="mobile-item"><Icon name="more" /><span>More</span></button></div>
    </nav>
  </>
}
