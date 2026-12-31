import { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { getMyProfile, logout } from '../../services/auth'
import Sidebar from './Sidebar'
import Icon from '../ui/Icon'

export default function AppLayout() {
  const [profile, setProfile] = useState(null)
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState(false)
  const navigate = useNavigate()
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
  function signOut() {
    logout()
    navigate('/login', { replace: true })
  }
  return <div className="app-canvas flex min-h-screen">
    <Sidebar profile={profile} />
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-[#e0e5dc] bg-[#fffefa]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
        <p className="hidden shrink-0 text-xs font-bold uppercase tracking-[0.12em] text-[#647267] lg:block">Campus community</p>
        <form onSubmit={search} role="search" className="ml-auto flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#dce4da] bg-[#f3f5ef] px-3 py-2 sm:max-w-sm">
          <button type="submit" aria-label="Search" className="shrink-0 rounded-md p-1 text-[#526e5a] hover:bg-[#e0e8dd]"><Icon name="explore" size={18} /></button>
          <input aria-label="Search campus" placeholder="Search campus" value={query} onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent! text-sm outline-none" />
        </form>
        <div className="relative">
          <button type="button" aria-label="Account menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d9e2d7] bg-[#e6eee3] font-bold text-[#315842]">{profile?.username ? profile.username[0].toUpperCase() : <Icon name="profile" />}</button>
          {menu && <div className="absolute right-0 top-12 w-44 space-y-1 rounded-xl border border-[#dce4da] bg-white p-2 shadow-lg">
            <Link to="/profile" onClick={() => setMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-[#eef4f0]">My profile</Link>
            <button type="button" onClick={signOut} className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#874832] hover:bg-[#f7eee9]">Log out</button>
          </div>}
        </div>
      </header>
      <main className="min-w-0 px-4 pb-24 pt-6 sm:px-6 md:pb-8 lg:px-8 lg:pt-8"><Outlet context={{ profile }} /></main>
    </div>
  </div>
}
