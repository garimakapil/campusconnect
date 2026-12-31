
import { Outlet, Link } from 'react-router-dom'
import Sidebar from './Sidebar'

function AppLayout() {
  return (
    <div className="app-canvas flex min-h-screen flex-col md:flex-row">
      <Sidebar />

      <div className="min-h-screen min-w-0 flex-1">
        <header className="relative z-20 flex h-14 items-center justify-between border-b border-[#e7e9e2] bg-[#fffefa]/95 px-4 sm:px-6 lg:px-8 md:sticky md:top-0 md:h-16 md:backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#838c82]">
            Campus community
          </p>

          <Link
            to="/profile"
            aria-label="Open my profile"
            title="My Profile"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d9e2d7] bg-[#edf2eb] text-[#315842] transition hover:border-[#b9cbb8] hover:bg-[#e2ebdf] hover:shadow-sm"
          >
            <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
          </Link>
        </header>

        <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppLayout
