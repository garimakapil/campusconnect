import AppPageHeader from '../../components/ui/AppPageHeader'

import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import {
  getPublicProfile,
  followUser,
  unfollowUser,
  sendConnectionRequest,
  respondToConnectionRequest,
} from '../../services/auth'

function PublicProfilePage() {
  const { userId } = useParams()
  const { profile: viewer } = useOutletContext() || {}

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const loadProfile = useCallback(async () => {
    try {
      setError('')
      const data = await getPublicProfile(userId)
      setProfile(data)
    } catch {
      setError('Unable to load this profile.')
    }
  }, [userId])

  useEffect(() => {
    async function initialLoad() {
      try {
        setLoading(true)
        await loadProfile()
      } finally {
        setLoading(false)
      }
    }

    initialLoad()
  }, [loadProfile])

  async function handleFollow() {
    try {
      setActionLoading(true)

      if (profile.is_following) {
        await unfollowUser(userId)
      } else {
        await followUser(userId)
      }

      await loadProfile()
    } catch (err) {
      setError(err.message || 'Unable to update follow status.')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleConnect() {
    try {
      setActionLoading(true)
      await sendConnectionRequest(userId)
      await loadProfile()
    } catch (err) {
      setError(err.message || 'Unable to send connection request.')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleRespond(action) {
    try {
      setActionLoading(true)

      await respondToConnectionRequest(
        profile.connection_id,
        action
      )

      await loadProfile()
    } catch (err) {
      setError(err.message || 'Unable to respond to connection request.')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return <p role="status" className="surface-card p-8 text-center text-sm text-slate-500">Loading profile...</p>
  }

  if (error || !profile) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
        {error || 'Profile not found.'}
      </div>
    )
  }

  const connectionStatus = profile.connection_status

  const isConnected =
    connectionStatus === 'sent_accepted' ||
    connectionStatus === 'received_accepted'

  const requestSent = connectionStatus === 'sent_pending'
  const requestReceived = connectionStatus === 'received_pending'
  const requestRejected =
    connectionStatus === 'sent_rejected' ||
    connectionStatus === 'received_rejected'

  return (
    <div className="mx-auto max-w-4xl space-y-5">

      <AppPageHeader kind="connect" title={profile.username || "Member profile"} description="Community member profile" />
      {/* Profile header */}
      <section className="surface-card p-5 sm:p-7">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">

          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold uppercase text-blue-700">
            {profile.username?.charAt(0) || '?'}
          </div>

          <div className="flex-1">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {profile.username}
            </h2>

            <p className="mt-1 text-sm font-medium capitalize text-blue-700">
              {profile.user_type}
            </p>

            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 1.7 12.1 3l2.5-.1 1.1 2.2 2.2 1.1-.1 2.5 1.3 2.1-1.3 2.1.1 2.5-2.2 1.1-1.1 2.2-2.5-.1L10 20l-2.1-1.3-2.5.1-1.1-2.2-2.2-1.1.1-2.5L.9 10l1.3-2.1-.1-2.5 2.2-1.1 1.1-2.2 2.5.1L10 1.7Zm3.5 6.2a.8.8 0 0 0-1.2-1L9 10.7 7.7 9.4a.8.8 0 0 0-1.1 1.2l1.9 1.9a.8.8 0 0 0 1.2 0l3.8-4.6Z" clipRule="evenodd" /></svg>
              Verified account
            </p>

            {profile.department && (
              <p className="mt-2 text-sm text-slate-500">
                {profile.department}
              </p>
            )}
            
            {/* Profile Statistics */}
<div className="mt-5 grid grid-cols-3 gap-3">

  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-center">
    <p className="text-xl font-bold text-blue-700">
      {profile.followers_count ?? 0}
    </p>
    <p className="text-xs text-gray-600">Followers</p>
  </div>

  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-center">
    <p className="text-xl font-bold text-blue-700">
      {profile.following_count ?? 0}
    </p>
    <p className="text-xs text-gray-600">Following</p>
  </div>

  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-center">
    <p className="text-xl font-bold text-blue-700">
      {profile.connections_count ?? 0}
    </p>
    <p className="text-xs text-gray-600">Connections</p>
  </div>

</div>

          </div>
        </div>

        {/* Follow and Connect buttons */}
        <div className="mt-6 flex flex-wrap gap-3">
          {viewer?.user_type === 'student' && ['alumni', 'faculty'].includes(profile.user_type) &&
            <Link className="btn-primary" to={'/mentorship?mentor=' + userId}>Request mentorship</Link>}

          <button
            onClick={handleFollow}
            disabled={actionLoading}
            className="btn-secondary disabled:opacity-50"
          >
            {actionLoading
              ? 'Please wait...'
              : profile.is_following
                ? 'Unfollow'
                : 'Follow'}
          </button>

          {isConnected ? (
            <button
              disabled
              className="rounded-lg bg-green-100 px-5 py-2 font-medium text-green-700"
            >
              Connected
            </button>
          ) : requestSent ? (
            <button
              disabled
              className="rounded-lg bg-blue-100 px-5 py-2 font-medium text-blue-700"
            >
              Request Sent
            </button>
          ) : requestReceived ? (
            <>
              <button
                onClick={() => handleRespond('accept')}
                disabled={actionLoading}
                className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Accept Request
              </button>

              <button
                onClick={() => handleRespond('reject')}
                disabled={actionLoading}
                className="rounded-lg border border-gray-300 px-5 py-2 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Reject
              </button>
            </>
          ) : (
            <button
              onClick={handleConnect}
              disabled={actionLoading || requestRejected}
              className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {requestRejected ? 'Request Rejected' : 'Connect'}
            </button>
          )}

        </div>

        {profile.bio && (
        <p className="mt-5 whitespace-pre-wrap border-t border-slate-100 pt-5 leading-7 text-slate-700">
            {profile.bio}
          </p>
        )}

      </section>

      {/* Education */}
      {(profile.education || profile.batch_year || profile.graduation_year) && (
        <ProfileSection title="Education">
          {profile.education && <p>{profile.education}</p>}
          {profile.batch_year && <p>Batch: {profile.batch_year}</p>}
          {profile.graduation_year && (
            <p>Graduation year: {profile.graduation_year}</p>
          )}
        </ProfileSection>
      )}

      {/* Experience */}
      {(profile.experience || profile.company || profile.job_title) && (
        <ProfileSection title="Experience">
          {profile.job_title && <p>{profile.job_title}</p>}
          {profile.company && <p>{profile.company}</p>}
          {profile.experience && (
            <p className="whitespace-pre-wrap">{profile.experience}</p>
          )}
        </ProfileSection>
      )}

      {/* Skills */}
      {profile.skills && (
        <ProfileSection title="Skills">
          <p className="whitespace-pre-wrap">{profile.skills}</p>
        </ProfileSection>
      )}

      {/* Interests */}
      {profile.interests && (
        <ProfileSection title="Interests">
          <p className="whitespace-pre-wrap">{profile.interests}</p>
        </ProfileSection>
      )}

      {/* Projects */}
      {profile.projects && (
        <ProfileSection title="Projects">
          <p className="whitespace-pre-wrap">{profile.projects}</p>
        </ProfileSection>
      )}

    </div>
  )
}

function ProfileSection({ title, children }) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <h2 className="mb-3 text-lg font-semibold tracking-tight text-slate-900">
        {title}
      </h2>
      <div className="space-y-2 text-sm leading-7 text-slate-600">
        {children}
      </div>
    </section>
  )
}

export default PublicProfilePage
