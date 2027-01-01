import { useEffect } from 'react'
import { communityRequest } from '../../services/community'

export default function ThemeController() {
  useEffect(() => {
    let active = true, theme = 'system'
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function apply() { document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme }
    function change(event) { theme = event.detail; apply() }
    communityRequest('preferences/').then(prefs => { if (active) { theme = prefs.theme; apply() } }).catch(() => {})
    media.addEventListener('change', apply)
    window.addEventListener('campus-theme', change)
    return () => {
      active = false
      media.removeEventListener('change', apply)
      window.removeEventListener('campus-theme', change)
      delete document.documentElement.dataset.theme
    }
  }, [])
  return null
}
