
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../../services/auth'

function LoginPage() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(username, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to log in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f6fa] px-4 py-10">
      <div aria-hidden="true" className="absolute -left-28 -top-32 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-40 -right-20 h-[28rem] w-[28rem] rounded-full bg-indigo-200/35 blur-3xl" />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-blue-950/[0.07] sm:p-9">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-blue-950">
            CampusConnect
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Your campus. Your community. Your connections.
          </p>
        </div>

        <h2 className="mb-2 text-xl font-semibold tracking-tight text-slate-900">
          Welcome back
        </h2>

        <p className="mb-6 text-sm text-slate-500">
          Log in to continue to your community.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="login-username" className="mb-2 block text-sm font-medium text-slate-700">
              Username
            </label>

            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              autoComplete="username"
              className="field-control"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>

            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="field-control"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New to CampusConnect?{' '}
          <Link to="/" className="text-blue-600 font-medium">
            Explore the community
          </Link>
        </p>

      </div>
    </div>
  )
}

export default LoginPage
