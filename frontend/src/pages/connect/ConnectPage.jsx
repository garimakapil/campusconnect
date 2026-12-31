
import { useCallback, useEffect, useState } from 'react'

import {
  getPeople,
  followUser,
  unfollowUser,
  sendConnectionRequest,
  getIncomingConnectionRequests,
  respondToConnectionRequest,
} from '../../services/auth'
import { useNavigate } from 'react-router-dom'

const userTypes = [
  { value: 'student', label: 'Students' },
  { value: 'alumni', label: 'Alumni' },
  { value: 'faculty', label: 'Faculty' },
]

function ConnectPage() {
  const [people, setPeople] = useState([])
  const [requests, setRequests] = useState([])

  const [search, setSearch] = useState('')
  const [userType, setUserType] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [message, setMessage] = useState('')

  const navigate = useNavigate()

  const loadPeople = useCallback(async (filters = {}) => {
    try {
      const data = await getPeople(filters)
      setPeople(data)
    } catch {
      setError('Unable to load people.')
    }
  }, [])

  const loadRequests = useCallback(async () => {
    try {
      const data = await getIncomingConnectionRequests()
      setRequests(data)
    } catch {
      setError('Unable to load connection requests.')
    }
  }, [])

  const loadAll = useCallback(async (filters = {}) => {
    setLoading(true)
    setError('')

    await Promise.all([
      loadPeople(filters),
      loadRequests(),
    ])

    setLoading(false)
  }, [loadPeople, loadRequests])

  useEffect(() => {
    const timer = window.setTimeout(() => loadAll(), 0)
    return () => window.clearTimeout(timer)
  }, [loadAll])

  function handleSearch(e) {
    e.preventDefault()

    loadAll({
      search: search.trim(),
      user_type: userType,
      department: department.trim(),
      graduation_year: graduationYear,
    })
  }

  function clearFilters() {
    setSearch('')
    setUserType('')
    setDepartment('')
    setGraduationYear('')
    loadAll()
  }

  async function handleFollow(person) {
    setActionLoading(person.user_id)
    setMessage('')
    setError('')

    try {
      if (person.is_following) {
        await unfollowUser(person.user_id)
        setMessage(`You unfollowed ${person.username}.`)
      } else {
        await followUser(person.user_id)
        setMessage(`You are now following ${person.username}.`)
      }

      await loadPeople({
        search,
        user_type: userType,
        department,
        graduation_year: graduationYear,
      })
    } catch {
      setError('Unable to update follow status.')
    } finally {
      setActionLoading(null)
    }
  }

  async function handleConnect(person) {
    setActionLoading(person.user_id)
    setMessage('')
    setError('')

    try {
      await sendConnectionRequest(person.user_id)
      setMessage(`Connection request sent to ${person.username}.`)

      await loadPeople({
        search,
        user_type: userType,
        department,
        graduation_year: graduationYear,
      })
    } catch {
      setError('Unable to send connection request.')
    } finally {
      setActionLoading(null)
    }
  }

  async function handleRespond(connectionId, action, username) {
    setActionLoading(connectionId)
    setMessage('')
    setError('')

    try {
      await respondToConnectionRequest(connectionId, action)

      setMessage(
        action === 'accept'
          ? `You are now connected with ${username}.`
          : `Connection request from ${username} rejected.`
      )

      await loadAll({
        search,
        user_type: userType,
        department,
        graduation_year: graduationYear,
      })
    } catch {
      setError('Unable to process the connection request.')
    } finally {
      setActionLoading(null)
    }
  }

  function getConnectionLabel(status) {
    switch (status) {
      case 'sent_pending':
        return 'Request Sent'
      case 'received_pending':
        return 'Respond to Request'
      case 'sent_accepted':
      case 'received_accepted':
        return 'Connected'
      case 'sent_rejected':
        return 'Request Rejected'
      case 'received_rejected':
        return 'Request Declined'
      default:
        return 'Connect'
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">

      <div>
        <p className="page-eyebrow">CampusConnect / Connect</p>
        <h1 className="page-title">Find your people</h1>
        <p className="page-description">
          Discover and connect with students, alumni and faculty.
        </p>
      </div>

      {message && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Incoming connection requests */}
      {requests.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Connection requests ({requests.length})
          </h2>

          <div className="space-y-3">
            {requests.map((request) => (
              <div
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-100 p-4"
              >
                <div>
                  <p className="font-semibold text-gray-900">
                    {request.username}
                  </p>
                  <p className="text-sm capitalize text-gray-500">
                    {request.user_type}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      handleRespond(request.id, 'accept', request.username)
                    }
                    disabled={actionLoading === request.id}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Accept
                  </button>

                  <button
                    onClick={() =>
                      handleRespond(request.id, 'reject', request.username)
                    }
                    disabled={actionLoading === request.id}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search and filters */}
      <section className="surface-card p-5 sm:p-6">
        <form onSubmit={handleSearch} className="space-y-4">

          <input
            aria-label="Search people"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, skills, company or job title..."
            className="field-control"
          />

          <div className="grid gap-4 sm:grid-cols-3">

            <select
              aria-label="Filter by account type"
              value={userType}
              onChange={(e) => setUserType(e.target.value)}
              className="field-control"
            >
              <option value="">All people</option>
              {userTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>

            <input
              aria-label="Filter by department"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Department"
              className="field-control"
            />

            <input
              aria-label="Filter by graduation year"
              type="number"
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              placeholder="Graduation year"
              className="field-control"
            />

          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
            >
              Search
            </button>

            <button
              type="button"
              onClick={clearFilters}
              className="btn-secondary"
            >
              Clear filters
            </button>
          </div>
        </form>
      </section>

      {/* People directory */}
      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          People in your community ({people.length})
        </h2>

        {loading ? (
          <p className="py-8 text-center text-gray-500">
            Loading people...
          </p>
        ) : people.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <h3 className="font-medium text-gray-800">
              No people found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

            {people.map((person) => {
              const connectionLabel = getConnectionLabel(
                person.connection_status
              )

              return (
                <article
                  key={person.id}
                  className="surface-card p-5"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold uppercase text-blue-700">
                      {person.username?.charAt(0) || '?'}
                    </div>

                    <div className="min-w-0">
                      <button type="button" onClick={() => navigate(`/connect/people/${person.user_id}`)} className="text-left font-semibold text-slate-900 hover:text-blue-700 hover:underline focus-visible:underline">
                        {person.username}
                      </button>

                      <p className="text-xs capitalize text-blue-700">
                        {person.user_type}
                      </p>

                      <p className="text-xs font-medium text-emerald-700">
                        ✓ Verified account
                      </p>
                    </div>
                  </div>

                  {person.bio && (
                    <p className="mt-4 line-clamp-3 text-sm leading-6 text-gray-600">
                      {person.bio}
                    </p>
                  )}

                  <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                    {person.department && (
                      <p className="text-sm text-gray-600">
                        Department: {person.department}
                      </p>
                    )}

                    {person.graduation_year && (
                      <p className="text-sm text-gray-600">
                        Graduation: {person.graduation_year}
                      </p>
                    )}

                    {person.company && (
                      <p className="text-sm text-gray-600">
                        Company: {person.company}
                      </p>
                    )}

                    {person.job_title && (
                      <p className="text-sm text-gray-600">
                        Role: {person.job_title}
                      </p>
                    )}

                    {person.skills && (
                      <p className="text-sm text-gray-600">
                        Skills: {person.skills}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">

                    <button
                      onClick={() => handleFollow(person)}
                      disabled={actionLoading === person.user_id}
                      className="btn-secondary min-h-10 px-3 py-2 text-xs disabled:opacity-50"
                    >
                      {person.is_following ? 'Unfollow' : 'Follow'}
                    </button>

                    {person.connection_status === 'received_pending' ? (
                      <span className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                        Request received
                      </span>
                    ) : (
                      <button
                        onClick={() => handleConnect(person)}
                        disabled={
                          actionLoading === person.user_id ||
                          person.connection_status !== null
                        }
                        className="btn-primary min-h-10 px-3 py-2 text-xs disabled:opacity-50"
                      >
                        {connectionLabel}
                      </button>
                    )}

                  </div>
                </article>
              )
            })}

          </div>
        )}
      </section>

    </div>
  )
}

export default ConnectPage
