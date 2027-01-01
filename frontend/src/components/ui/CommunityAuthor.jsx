export default function CommunityAuthor({ name, prefix }) {
  const label = name || 'Community member'
  const tone = [...label].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4
  return <span className="community-author">
    <span className={`community-author__avatar tone-${tone + 1}`} aria-hidden="true">{label.charAt(0).toUpperCase()}</span>
    <span><small>{prefix}</small><strong>{label}</strong></span>
  </span>
}
