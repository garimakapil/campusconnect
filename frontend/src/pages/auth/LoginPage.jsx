import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../../services/auth'
import { CampusArt, CampusMark } from '../../components/ui/CampusArt'

export default function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to log in.')
    } finally { setLoading(false) }
  }
  return <div className="login-shell">
    <section className="login-story">
      <div className="brand-lockup"><CampusMark size={48} /><span><strong>CampusConnect</strong><small>Campus community</small></span></div>
      <div className="login-story-content"><p className="hero-eyebrow"><span /> Your campus network</p>
        <h1>Where campus<br />comes together<span className="hero-period">.</span></h1>
        <p>Meet people, exchange ideas and discover opportunities across your campus community.</p>
        <CampusArt className="login-art" />
      </div>
    </section>
    <section className="login-form-panel"><div className="login-form-inner">
      <div className="login-mobile-brand brand-lockup"><CampusMark /><span><strong>CampusConnect</strong></span></div>
      <p className="page-eyebrow">Member access</p><h2 className="page-title">Welcome back</h2>
      <p className="page-description">Log in to continue to your campus community.</p>
      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div><label htmlFor="login-username" className="field-label">Username</label>
          <input id="login-username" type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter your username" required autoComplete="username" className="field-control" /></div>
        <div><label htmlFor="login-password" className="field-label">Password</label>
          <input id="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required autoComplete="current-password" className="field-control" /></div>
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="mt-6 text-sm text-muted">New to CampusConnect? <Link to="/" className="text-link">Explore the community</Link></p>
    </div></section>
  </div>
}
