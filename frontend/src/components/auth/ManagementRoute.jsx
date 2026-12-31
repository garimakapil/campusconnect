import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getManagementAccess } from '../../services/auth'

function ManagementRoute({ role, children }) {
  const [access, setAccess] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    getManagementAccess()
      .then((result) => { if (alive) setAccess(result) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  if (!access && !failed) {
    return <div role="status" className="surface-card p-8 text-center text-sm text-slate-500">Checking access...</div>
  }

  const allowed = role === 'owner' ? access?.is_superuser : access?.is_staff
  if (failed || !allowed) {
    return <section className="surface-card mx-auto max-w-2xl p-8 text-center sm:p-10">
      <p className="page-eyebrow">Restricted area</p>
      <h1 className="page-title">Access unavailable</h1>
      <p className="page-description mx-auto">Your account does not have permission to view this page.</p>
      <Link to="/" className="btn-primary mt-6">Back to home</Link>
    </section>
  }

  return children
}

export default ManagementRoute
