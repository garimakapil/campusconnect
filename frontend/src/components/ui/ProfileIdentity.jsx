export default function ProfileIdentity({ person, onOpen }) {
  const name = person.username || 'Community member'
  const tone = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4
  const skills = Array.isArray(person.skills) ? person.skills : String(person.skills || '').split(',')
  const tags = skills.map(skill => String(skill).trim()).filter(Boolean).slice(0, 3)
  const headline = [person.job_title, person.company].filter(Boolean).join(' at ') || person.department || ''
  return <>
    <div className={`profile-cover profile-cover--${tone}`} style={person.cover_data ? { backgroundImage: `url("${person.cover_data}")` } : undefined} aria-hidden="true"><i /><i /></div>
    <div className="profile-identity">
      <div className={`profile-monogram tone-${tone + 1}`} aria-hidden="true">{person.avatar_data ? <img src={person.avatar_data} alt="" /> : name.charAt(0).toUpperCase()}</div>
      <div className="profile-identity__top">
        <div>
          {onOpen ? <button type="button" className="profile-name" onClick={onOpen}>{name}</button> : <strong className="profile-name">{name}</strong>}
          <p className="profile-role">{person.user_type}</p>
        </div>
        {person.verification_status === 'verified' && <span className="profile-verified" title="Verified account" aria-label="Verified account">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="m6.5 10 2.3 2.3 4.7-5"/></svg> Verified
        </span>}
      </div>
      {headline && <p className="profile-headline">{headline}</p>}
      {person.bio && <p className="profile-bio">{person.bio}</p>}
      {tags.length > 0 && <div className="profile-skills" aria-label="Skills">{tags.map((skill, index) => <span key={index}>{skill}</span>)}</div>}
    </div>
  </>
}
