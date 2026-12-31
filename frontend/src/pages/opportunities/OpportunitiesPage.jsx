
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import SaveButton from '../../components/ui/SaveButton'
import PosterPreview from '../../components/ui/PosterPreview'
import {
  getOpportunities,
  createOpportunity,
} from '../../services/auth'

const opportunityTypes = [
  { value: 'job', label: 'Job' },
  { value: 'internship', label: 'Internship' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'competition', label: 'Competition' },
  { value: 'research', label: 'Research' },
  { value: 'scholarship', label: 'Scholarship' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'event', label: 'Event' },
]

function OpportunitiesPage() {
  const { profile } = useOutletContext() || {}
  const location = useLocation()
  const [opportunities, setOpportunities] = useState([])
  const [composing, setComposing] = useState(false)
  const [sort, setSort] = useState('recent')
  const [selectedType, setSelectedType] = useState('all')

  const [title, setTitle] = useState('')
  const [type, setType] = useState('internship')
  const [organization, setOrganization] = useState('')
  const [description, setDescription] = useState('')
  const [applicationUrl, setApplicationUrl] = useState('')
  const [deadline, setDeadline] = useState('')
  const [poster, setPoster] = useState(null)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const loadOpportunities = useCallback(async () => {
    try {
      setError('')
      const data = await getOpportunities()
      setOpportunities(data)
    } catch {
      setError('Unable to load opportunities. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => loadOpportunities(), 0)
    return () => window.clearTimeout(timer)
  }, [loadOpportunities])

  useEffect(() => {
    if (!loading && location.hash.startsWith('#opportunity-')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
    }
  }, [loading, location.hash])

  const filteredOpportunities = useMemo(() => {
    const items = selectedType === 'all' ? [...opportunities] : opportunities.filter(item => item.opportunity_type === selectedType)
    return items.sort((a, b) => sort === 'deadline'
      ? (a.deadline || '9999').localeCompare(b.deadline || '9999')
      : (b.created_at || '').localeCompare(a.created_at || ''))
  }, [opportunities, selectedType, sort])

  async function handleSubmit(e) {
    e.preventDefault()

    if (!title.trim() || !description.trim()) {
      setError('Please fill in the required fields.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess(false)

    try {
      const payload = {
        title: title.trim(),
        opportunity_type: type,
        organization: organization.trim(),
        description: description.trim(),
        application_url: applicationUrl.trim(),
        deadline: deadline || null,
      }
      if (poster) {
        const form = new FormData()
        Object.entries(payload).forEach(([key, value]) => { if (value !== null) form.append(key, value) })
        form.append('poster', poster)
        await createOpportunity(form)
      } else {
        await createOpportunity(payload)
      }

      setTitle('')
      setType('internship')
      setOrganization('')
      setDescription('')
      setApplicationUrl('')
      setDeadline('')
      setPoster(null)
      setSuccess(true)
      setComposing(false)
    } catch {
      setError('Unable to submit the opportunity. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function formatDate(date) {
    if (!date) return 'Not specified'

    const parsed = new Date(date.length === 10 ? `${date}T00:00:00` : date)
    if (Number.isNaN(parsed.getTime())) return 'Not specified'
    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Heading */}
      <div>
        <p className="page-eyebrow">CampusConnect / Opportunities</p>
        <h1 className="page-title">Find your next opportunity</h1>
        <p className="page-description">
          Discover jobs, internships, hackathons, scholarships and more.
        </p>
      </div>

      {/* Submission form */}
      <div className="surface-card p-5 sm:p-6">
        <button type="button" aria-expanded={composing} onClick={() => setComposing(!composing)} className="flex w-full items-center justify-between text-left font-semibold text-[#4839ad]">
          {composing ? 'Close submission form' : 'Share an opportunity'} <span aria-hidden="true">{composing ? '−' : '+'}</span>
        </button>
        {success && !composing && <p role="status" className="mt-3 text-sm text-[#4b3bb4]">Your opportunity was submitted for moderation.</p>}

        {composing && <form onSubmit={handleSubmit} className="mt-4 space-y-4">

          <div>
            <label htmlFor="opportunity-title" className="mb-1 block text-sm font-medium text-slate-700">
              Opportunity title *
            </label>
            <input
              id="opportunity-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Software Engineering Internship"
              maxLength={255}
              required
              className="field-control"
            />
          </div>

          <div>
            <label htmlFor="opportunity-poster" className="field-label">Event poster (optional)</label>
            <input id="opportunity-poster" type="file" accept="image/png,image/jpeg,image/webp" className="field-control"
              onChange={e => {
                const file = e.target.files?.[0] || null
                if (file && file.size > 3 * 1024 * 1024) {
                  e.target.value = ''; setPoster(null); setError('Poster must be at most 3 MB.')
                } else { setPoster(file); setError('') }
              }} />
            <p className="meta-text mt-1">PNG, JPEG or WebP, up to 3 MB. The latest approved poster appears once when members open the app.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">

            <div>
              <label htmlFor="opportunity-type" className="mb-1 block text-sm font-medium text-slate-700">
                Category *
              </label>
              <select
                id="opportunity-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="field-control"
              >
                {opportunityTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="opportunity-organization" className="mb-1 block text-sm font-medium text-slate-700">
                Organization
              </label>
              <input
                id="opportunity-organization"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Company or organization"
                maxLength={255}
                className="field-control"
              />
            </div>

          </div>

          <div>
            <label htmlFor="opportunity-description" className="mb-1 block text-sm font-medium text-slate-700">
              Description *
            </label>
            <textarea
              id="opportunity-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the opportunity, eligibility, requirements and other details..."
              rows={5}
              required
              className="field-control min-h-32 resize-y"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">

            <div>
              <label htmlFor="opportunity-url" className="mb-1 block text-sm font-medium text-slate-700">
                Application URL
              </label>
              <input
                id="opportunity-url"
                type="url"
                value={applicationUrl}
                onChange={(e) => setApplicationUrl(e.target.value)}
                placeholder="https://example.com/apply"
                className="field-control"
              />
            </div>

            <div>
              <label htmlFor="opportunity-deadline" className="mb-1 block text-sm font-medium text-slate-700">
                Application deadline
              </label>
              <input
                id="opportunity-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="field-control"
              />
            </div>

          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>
          )}

          {success && (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              Opportunity submitted successfully! It will appear once approved.
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Submitting...' : 'Submit opportunity'}
            </button>
          </div>

        </form>}
      </div>

      {/* Opportunity feed */}
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Explore opportunities
          </h2>

          <div className="flex flex-wrap gap-2">
          <select
            aria-label="Sort opportunities"
            value={sort}
            onChange={e => setSort(e.target.value)}
            className="field-control w-auto"
          >
            <option value="recent">Most recent</option>
            <option value="deadline">Deadline first</option>
          </select>
          <select
            aria-label="Filter opportunities by category"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="field-control w-full sm:w-auto"
          >
            <option value="all">All categories</option>
            {opportunityTypes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          </div>
        </div>

        {loading ? (
          <p role="status" className="surface-card py-8 text-center text-sm text-slate-500">
            Loading opportunities...
          </p>
        ) : error && opportunities.length === 0 ? (
          <div className="surface-card p-8 text-center">
            <p role="alert" className="text-sm text-slate-600">{error}</p>
            <button
              onClick={loadOpportunities}
              className="btn-secondary mt-3 min-h-10 px-3 py-2 text-xs"
            >
              Try again
            </button>
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <div className="surface-card p-8 text-center">
            <h3 className="font-semibold text-slate-800">
              No opportunities found
            </h3>
              <p className="mt-1 text-sm text-slate-500">
              Try another category or share an opportunity with your community.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOpportunities.map((item) => (
              <article
                key={item.id}
                id={'opportunity-' + item.id}
                className="surface-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {opportunityTypes.find(
                      (option) => option.value === item.opportunity_type
                    )?.label || item.opportunity_type}
                  </span>

                  <span className="text-xs text-slate-400">
                    Posted {formatDate(item.created_at)}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold tracking-tight text-slate-900">
                  {item.title}
                </h3>

                {item.organization && (
                  <p className="mt-1 text-sm font-medium text-slate-600">
                    {item.organization}
                  </p>
                )}

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                  {item.description}
                </p>
                {item.has_poster && <PosterPreview id={item.id} title={item.title} />}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">
                      Deadline: {formatDate(item.deadline)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Shared by {item.author_name}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                  <SaveButton username={profile?.username} item={{ key: 'opportunity:' + item.id, kind: 'Opportunity', title: item.title, href: '/opportunities#opportunity-' + item.id, stage: 'Saved' }} />
                  {item.application_url && (
                    <a
                      href={item.application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary min-h-10 px-3 py-2 text-xs"
                    >
                      Apply / Register
                    </a>
                  )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

export default OpportunitiesPage
