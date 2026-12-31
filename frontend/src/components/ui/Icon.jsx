const paths = {
  home: 'm3 10 9-7 9 7v10h-7v-7h-4v7H3z',
  ask: 'M4 4h16v13H9l-5 4z M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3 M12 16h.01',
  share: 'M12 16V3m0 0L7 8m5-5 5 5 M4 13v7h16v-7',
  opportunities: 'M3 7h18v13H3z M8 7V4h8v3 M3 12h18',
  connect: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M3 20a6 6 0 0 1 12 0 M17 5a3 3 0 0 1 0 6 M17 14a5 5 0 0 1 5 6',
  messages: 'M3 5h18v13H8l-5 3z M7 10h10 M7 14h6',
  notifications: 'M18 9a6 6 0 0 0-12 0c0 6-3 8-3 9h18c0-1-3-3-3-9 M10 21h4',
  explore: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15 M16 16l5 5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21a8 8 0 0 1 16 0',
  moderation: 'm12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z m-4 9 3 3 5-6',
  owner: 'M3 21h18 M6 21V8h12v13 M9 8V4h6v4 M9 12h6 M9 16h6',
  calendar: 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  plus: 'M12 4v16 M4 12h16',
}

export default function Icon({ name, size = 20, className = '' }) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.profile} /></svg>
}
