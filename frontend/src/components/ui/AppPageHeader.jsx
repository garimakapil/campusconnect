import Icon from './Icon'

export default function AppPageHeader({ kind = 'profile', title, description, children }) {
  return <header className={`community-hero app-page-hero community-hero--${kind}`}>
    <div className="community-hero__art" aria-hidden="true" />
    <div className="community-hero__content">
      <div className="community-hero__mark"><Icon name={kind} size={26} /></div>
      <div><h1>{title}</h1><p>{description}</p></div>
    </div>
    {children && <div className="app-page-hero__aside">{children}</div>}
  </header>
}
