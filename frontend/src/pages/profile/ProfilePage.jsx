
import { useEffect, useState } from 'react'
import {
  getMyProfile,
  updateMyProfile,
  logout,
} from '../../services/auth'
import { useNavigate, useOutletContext } from 'react-router-dom'

const initialProfile = {
  department: '',
  batch_year: '',
  graduation_year: '',
  bio: '',
  skills: '',
  interests: '',
  education: '',
  experience: '',
  projects: '',
  company: '',
  job_title: '',
}

const fields = [
  {
    name: 'department',
    label: 'Department',
    placeholder: 'e.g. Computer Science and Engineering',
  },
  {
    name: 'batch_year',
    label: 'Batch Year',
    placeholder: 'e.g. 2024-2028',
  },
  {
    name: 'graduation_year',
    label: 'Graduation Year',
    placeholder: 'e.g. 2028',
    type: 'number',
  },
  {
    name: 'company',
    label: 'Company',
    placeholder: 'Your current company',
  },
  {
    name: 'job_title',
    label: 'Job Title',
    placeholder: 'Your current role',
  },
]

const textAreas = [
  {
    name: 'bio',
    label: 'About Me',
    placeholder: 'Tell the community about yourself...',
  },
  {
    name: 'skills',
    label: 'Skills',
    placeholder: 'e.g. Python, React, Machine Learning...',
  },
  {
    name: 'interests',
    label: 'Interests',
    placeholder: 'What are you interested in?',
  },
  {
    name: 'education',
    label: 'Education',
    placeholder: 'Your educational background...',
  },
  {
    name: 'experience',
    label: 'Experience',
    placeholder: 'Internships, work experience...',
  },
  {
    name: 'projects',
    label: 'Projects',
    placeholder: 'Tell us about your projects...',
  },
]

function ProfilePage() {
  const navigate = useNavigate()
  const { setProfile: updateLayoutProfile } = useOutletContext() || {}

  const [profile, setProfile] = useState(initialProfile)
  const [savedProfile, setSavedProfile] = useState(initialProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getMyProfile()
        const updatedProfile = { ...initialProfile, ...data }

        setProfile(updatedProfile)
        setSavedProfile(updatedProfile)
      } catch (err) {
        setError(err.message || 'Unable to load profile.')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const data = await updateMyProfile({
        ...profile,
        graduation_year: profile.graduation_year
          ? Number(profile.graduation_year)
          : null,
      })

      const updatedProfile = { ...profile, ...data }

      setProfile(updatedProfile)
      setSavedProfile(updatedProfile)
      updateLayoutProfile?.(updatedProfile)
      setEditing(false)
      setSuccess('Your profile has been updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to save profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setProfile(savedProfile)
    setEditing(false)
    setError('')
  }

  const handleEdit = () => {
    setProfile(savedProfile)
    setEditing(true)
    setError('')
    setSuccess('')
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const completionFields = ['department', 'bio', 'skills', 'interests', 'education', 'projects']
  const completed = completionFields.filter(name => String(savedProfile[name] || '').trim()).length
  const completion = Math.round(completed / completionFields.length * 100)

  const renderDetail = (label, value) => (
    <div className="py-3 border-b border-slate-100 last:border-0">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
        {label}
      </p>
      <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
        {value || 'Not added yet'}
      </p>
    </div>
  )

  const renderSection = (title, name) => (
    <div className="surface-card p-5 sm:p-6">
      <h3 className="mb-3 font-semibold tracking-tight text-slate-900">{title}</h3>
      <p className="text-sm text-slate-600 whitespace-pre-wrap leading-7">
        {profile[name] || 'Nothing added here yet.'}
      </p>
    </div>
  )

  if (loading) {
    return (
      <div role="status" className="surface-card p-10 text-center text-sm text-slate-500">
        Loading your profile...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Profile Header */}
      <div className="surface-card overflow-hidden">
        <div className="profile-cover" aria-hidden="true"><span>✦</span><span>✧</span></div>

        <div className="px-6 pb-6">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-10">
            <div className="h-20 w-20 rounded-2xl bg-white p-1 shadow-sm">
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-blue-100 text-3xl font-bold text-blue-800">
                {profile.username?.charAt(0)?.toUpperCase() || '•'}
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              {!editing ? (
                <button
                  type="button"
                  onClick={handleEdit}
                  aria-pressed={editing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-900/20 focus-visible:ring-4 focus-visible:ring-blue-200"
                >
                  <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m14 5 5 5M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></svg>
                  Edit Profile
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-100"
                >
                  <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-5 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-4 focus-visible:ring-rose-100"
              >
                <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>
                Log out
              </button>
            </div>
          </div>

          <div className="mt-4">
            <h1 className="page-title">
              My Profile
            </h1>
            <p className="page-description">
              Build your CampusConnect identity and connect with your campus community.
            </p>
            <div className="profile-progress">
              <div className="flex flex-wrap items-center justify-between gap-2"><strong>Profile completion</strong><span>{completion}%</span></div>
              <div className="progress-track" role="progressbar" aria-label="Profile completion" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100}><span style={{ width: completion + '%' }} /></div>
              <p>{completion === 100 ? 'Your core profile details are complete.' : 'Add your bio, skills, interests and other core details to help people find you.'}</p>
            </div>
            {/* Profile Statistics */}
<div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">

  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-center sm:p-4">
    <p className="text-2xl font-bold text-blue-700">
      {profile.followers_count ?? 0}
    </p>
    <p className="text-sm text-slate-600">Followers</p>
  </div>

  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-center sm:p-4">
    <p className="text-2xl font-bold text-blue-700">
      {profile.following_count ?? 0}
    </p>
    <p className="text-sm text-slate-600">Following</p>
  </div>

  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-center sm:p-4">
    <p className="text-2xl font-bold text-blue-700">
      {profile.connections_count ?? 0}
    </p>
    <p className="text-sm text-slate-600">Connections</p>
  </div>

</div>

            <div className="flex flex-wrap gap-2 mt-4">
              {profile.department && (
                <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                  {profile.department}
                </span>
              )}

              {profile.batch_year && (
                <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-medium">
                  Batch {profile.batch_year}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {editing ? (
        /* Edit Profile Form */
        <form
          onSubmit={handleSubmit}
          className="surface-card space-y-7 p-5 sm:p-6"
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Edit your information
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Keep your academic and professional details up to date.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-slate-800 mb-4">
              Academic and Professional Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {fields.map((field) => (
                <div key={field.name}>
                  <label htmlFor={`profile-${field.name}`} className="mb-2 block text-sm font-medium text-slate-700">
                    {field.label}
                  </label>

                  <input
                    id={`profile-${field.name}`}
                    type={field.type || 'text'}
                    name={field.name}
                    value={profile[field.name] ?? ''}
                    onChange={handleChange}
                    placeholder={field.placeholder}
                    className="field-control"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 space-y-5">
            <h3 className="font-semibold text-slate-800">
              About You
            </h3>

            {textAreas.map((field) => (
              <div key={field.name}>
                <label htmlFor={`profile-${field.name}`} className="mb-2 block text-sm font-medium text-slate-700">
                  {field.label}
                </label>

                <textarea
                  id={`profile-${field.name}`}
                  name={field.name}
                  value={profile[field.name] ?? ''}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  rows={3}
                  className="field-control min-h-24 resize-y"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      ) : (
        /* Read-only Profile View */
        <>
          <div className="surface-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Academic and Professional Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-10">
              {renderDetail('Department', profile.department)}
              {renderDetail('Batch Year', profile.batch_year)}
              {renderDetail('Graduation Year', profile.graduation_year)}
              {renderDetail('Company', profile.company)}
              {renderDetail('Job Title', profile.job_title)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderSection('About Me', 'bio')}
            {renderSection('Skills', 'skills')}
            {renderSection('Interests', 'interests')}
            {renderSection('Education', 'education')}
            {renderSection('Experience', 'experience')}
            {renderSection('Projects', 'projects')}
          </div>
        </>
      )}
    </div>
  )
}

export default ProfilePage
