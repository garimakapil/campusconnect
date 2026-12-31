import { Link } from 'react-router-dom'

const featured = [
  { title: 'Ask the community', description: 'Get advice and share what you know.', path: '/ask', icon: 'ask', tone: 'forest', eyebrow: 'QUESTIONS & ANSWERS', action: 'Browse questions' },
  { title: 'Meet your people', description: 'Find students, alumni, and faculty.', path: '/connect', icon: 'connect', tone: 'sage', eyebrow: 'CAMPUS NETWORK', action: 'Find connections' },
  { title: 'Find an opportunity', description: 'Explore roles, events, and more.', path: '/opportunities', icon: 'opportunities', tone: 'clay', eyebrow: 'GROW YOUR PATH', action: 'View opportunities' },
]

const moreWays = [
  { title: 'Share', description: 'Ideas, knowledge, and experiences', path: '/share', icon: 'share' },
  { title: 'Explore', description: 'Search across your community', path: '/explore', icon: 'explore' },
  { title: 'Messages', description: 'Continue a conversation', path: '/messages', icon: 'messages' },
  { title: 'Notifications', description: 'Catch up on recent activity', path: '/notifications', icon: 'notifications' },
]

function Icon({ name, size = 20 }) {
  const base = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'ask') return <svg {...base}><path d="M9.5 9a2.6 2.6 0 1 1 4.7 1.5c-.8 1-2.2 1.4-2.2 3" /><path d="M12 17.5h.01M4 4h16v16H4z" /></svg>
  if (name === 'share') return <svg {...base}><path d="M12 16V4m0 0L7 9m5-5 5 5" /><path d="M5 13v7h14v-7" /></svg>
  if (name === 'opportunities') return <svg {...base}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3M3 12h18m-11 0v2h4v-2" /></svg>
  if (name === 'connect') return <svg {...base}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20a6 6 0 0 1 12 0m1-3a4 4 0 0 1 5 3" /></svg>
  if (name === 'explore') return <svg {...base}><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5M13.5 7.5l-2 5-5 2 2-5 5-2Z" /></svg>
  if (name === 'messages') return <svg {...base}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5a7.5 7.5 0 1 1 17-3Z" /><path d="M7 11h7M7 14h5" /></svg>
  return <svg {...base}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
}

function FeaturedCard({ item, index }) {
  const tones = {
    forest: 'bg-[#234d3b] text-white border-[#234d3b] hover:bg-[#1d4232]',
    sage: 'bg-[#e8eee6] text-[#263b2d] border-[#dce5d9] hover:bg-[#e0e9de]',
    clay: 'bg-[#f1e7df] text-[#4c342a] border-[#e9d9ce] hover:bg-[#eddfd4]',
  }
  const iconTone = { forest: 'bg-white/10 text-white', sage: 'bg-white/70 text-[#41614a]', clay: 'bg-white/70 text-[#a45e42]' }

  return (
    <Link to={item.path} className={`group relative flex min-h-[236px] flex-col overflow-hidden rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/[0.06] sm:p-6 ${tones[item.tone]}`}>
      <span className="absolute right-5 top-4 text-[10px] font-bold tracking-[0.16em] opacity-45">0{index + 1}</span>
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTone[item.tone]}`}><Icon name={item.icon} /></span>
      <p className="mt-5 text-[10px] font-bold tracking-[0.15em] opacity-65">{item.eyebrow}</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">{item.title}</h2>
      <p className="mt-1 text-sm leading-5 opacity-75">{item.description}</p>
      <span className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-bold">{item.action}<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></span>
      {item.tone === 'forest' && <span aria-hidden="true" className="absolute -bottom-14 -right-12 h-40 w-40 rounded-full border border-white/10"><span className="absolute inset-5 rounded-full border border-white/10" /></span>}
      {item.tone === 'clay' && <span aria-hidden="true" className="absolute -bottom-12 -right-8 h-36 w-36 rounded-full border border-[#a45e42]/10" />}
    </Link>
  )
}

function HomePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-9 lg:space-y-11">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e0e4dc] pb-6">
        <div>
          <p className="page-eyebrow">CampusConnect / Home</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-[-0.04em] text-[#203329] sm:text-4xl">Your campus, closer.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6b756d] sm:text-base">A place to meet people, exchange ideas, and find your next opportunity.</p>
        </div>
        <Link to="/profile" className="btn-secondary">Go to my profile <span aria-hidden="true">↗</span></Link>
      </header>

      <section aria-labelledby="start-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><p className="page-eyebrow">Start with what matters</p><h2 id="start-title" className="mt-1 text-lg font-semibold tracking-tight text-[#28382d]">Your community, at a glance</h2></div>
          <span className="hidden text-xs font-medium text-[#929a91] sm:inline">Connect · Learn · Grow</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((item, index) => <FeaturedCard key={item.path} item={item} index={index} />)}
        </div>
      </section>

      <section aria-labelledby="more-title">
        <div className="mb-4"><p className="page-eyebrow">Keep moving</p><h2 id="more-title" className="mt-1 text-lg font-semibold tracking-tight text-[#28382d]">More ways to take part</h2></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {moreWays.map((item) => (
            <Link key={item.path} to={item.path} className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#e2e5df] bg-[#fffefa] p-4 transition hover:border-[#c3d2c3] hover:bg-white hover:shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef4f0] text-[#42634c]"><Icon name={item.icon} size={18} /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#2b3b30]">{item.title}</span><span className="mt-0.5 block truncate text-xs text-[#858e85]">{item.description}</span></span>
              <span aria-hidden="true" className="text-sm text-[#a1aaa0] transition group-hover:translate-x-0.5 group-hover:text-[#356047]">→</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

export default HomePage
