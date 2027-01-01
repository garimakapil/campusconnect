const marks = {
  share: <><path d="M4 5h16v12H9l-5 4V5Z"/><path d="M8 9h8M8 13h5"/></>,
  ask: <><path d="M4 5h16v12H9l-5 4V5Z"/><path d="M10 9a2.2 2.2 0 0 1 4.3.6c0 1.5-2.3 1.8-2.3 3.4M12 15h.01"/></>,
  opportunities: <><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></>,
  events: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M14 14h2"/></>,
  groups: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></>,
  people: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  mentor: <><path d="m2 9 10-5 10 5-10 5-10-5ZM6 11v5c3 4 9 4 12 0v-5M22 9v7"/></>,
}

export default function CommunityHeader({ kind, title, description, action, onAction, expanded }) {
  return <header className={`community-hero community-hero--${kind}`}>
    <div className="community-hero__art" aria-hidden="true" />
    <div className="community-hero__content">
      <div className="community-hero__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{marks[kind]}</svg>
      </div>
      <div><h1>{title}</h1><p>{description}</p></div>
    </div>
    {action && <button type="button" className="community-hero__action" onClick={onAction} aria-expanded={expanded}>
      <span aria-hidden="true">{expanded ? '−' : '+'}</span>{expanded ? 'Close' : action}
    </button>}
  </header>
}
