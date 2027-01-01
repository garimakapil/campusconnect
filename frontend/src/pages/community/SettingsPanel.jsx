import AppPageHeader from '../../components/ui/AppPageHeader'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { communityRequest } from '../../services/community'
import Icon from '../../components/ui/Icon'

const localKey = 'campusconnect:display-preferences'
function readDisplay() {
  try { return { compact: false, reducedMotion: false, ...JSON.parse(localStorage.getItem(localKey) || '{}') } }
  catch { return { compact: false, reducedMotion: false } }
}
function Toggle({ label, description, checked, onChange }) {
  return <label className="setting-row"><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" role="switch" className="switch-control" checked={!!checked} onChange={e => onChange(e.target.checked)} /></label>
}
export default function SettingsPanel() {
  const [prefs, setPrefs] = useState(null)
  const [display, setDisplay] = useState(readDisplay)
  const [status, setStatus] = useState('')
  const current = useRef(null), confirmed = useRef(null), revision = useRef(0), queue = useRef(Promise.resolve())
  useEffect(() => {
    let active = true
    communityRequest('preferences/').then(value => {
      if (!active) return
      current.current = value; confirmed.current = value; setPrefs(value)
    }).catch(() => { if (active) setStatus('Unable to load account preferences.') })
    return () => { active = false }
  }, [])
  function applyTheme(theme) { window.dispatchEvent(new CustomEvent('campus-theme', { detail: theme })) }
  function updateAccount(changes) {
    const next = { ...current.current, ...changes }, version = ++revision.current
    current.current = next; setPrefs(next); setStatus('Saving changes…')
    if (changes.theme) applyTheme(changes.theme)
    queue.current = queue.current.catch(() => {}).then(async () => {
      try {
        const saved = await communityRequest('preferences/', 'PATCH', { theme: next.theme, in_app: next.in_app, email_reminders: next.email_reminders })
        confirmed.current = saved
        if (revision.current === version) { current.current = saved; setPrefs(saved); setStatus('Changes saved.') }
      } catch {
        if (revision.current === version) {
          current.current = confirmed.current; setPrefs(confirmed.current)
          if (confirmed.current) applyTheme(confirmed.current.theme)
          setStatus('Could not save changes. Please try again.')
        }
      }
    })
  }
  function updateDisplay(key, value) {
    const next = { ...display, [key]: value }; setDisplay(next)
    try { localStorage.setItem(localKey, JSON.stringify(next)) } catch { setStatus('Could not save device preferences.') }
    window.dispatchEvent(new CustomEvent('campus-display', { detail: next }))
  }
  const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches
  return <div className="settings-page settings-redesign">
    <AppPageHeader kind="settings" title="Settings" description="Manage your profile, appearance and notifications."><span className="autosave-label" role="status">{status || 'Changes save automatically'}</span></AppPageHeader>
    <section className="settings-section"><div><h2>Account</h2><p>Your community profile.</p></div><div className="settings-content"><Link className="setting-row" to="/profile"><span><strong>Profile details</strong><small>Update your personal information</small></span><Icon name="profile" /></Link></div></section>
    {prefs && <>
      <section className="settings-section"><div><h2>Appearance</h2><p>Choose how CampusConnect looks.</p></div><div className="settings-content">
        <Toggle label="Dark mode" description="Use a dark interface." checked={prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark())} onChange={on => updateAccount({ theme: on ? 'dark' : 'light' })} />
        <Toggle label="Match device theme" description="Follow your device’s appearance." checked={prefs.theme === 'system'} onChange={on => updateAccount({ theme: on ? 'system' : systemDark() ? 'dark' : 'light' })} />
      </div></section>
      <section className="settings-section"><div><h2>Notifications</h2><p>Choose how you receive updates.</p></div><div className="settings-content">
        <Toggle label="In-app notifications" description="Receive activity updates in CampusConnect." checked={prefs.in_app} onChange={value => updateAccount({ in_app: value })} />
        <Toggle label="Email reminders" description="Enable reminders for saved opportunities." checked={prefs.email_reminders} onChange={value => updateAccount({ email_reminders: value })} />
      </div></section>
    </>}
    <section className="settings-section"><div><h2>This device</h2><p>Saved in this browser.</p></div><div className="settings-content">
      <Toggle label="Compact lists" description="Reduce spacing in content lists." checked={display.compact} onChange={value => updateDisplay('compact', value)} />
      <Toggle label="Reduce motion" description="Minimize transitions and animations." checked={display.reducedMotion} onChange={value => updateDisplay('reducedMotion', value)} />
    </div></section>
  </div>
}
