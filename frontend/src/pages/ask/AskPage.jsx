
import { useCallback, useEffect, useState } from 'react'
import { getQuestions, createQuestion } from '../../services/auth'
import { Link, useSearchParams } from 'react-router-dom'

const categories = [
  { value: 'academics', label: 'Academics' },
  { value: 'placements', label: 'Placements' },
  { value: 'internships', label: 'Internships' },
  { value: 'technology', label: 'Technology' },
  { value: 'career', label: 'Career Guidance' },
  { value: 'general', label: 'General' },
]

function AskPage() {
  const [searchParams] = useSearchParams()
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(() => searchParams.get('compose') === '1')
  const [notice, setNotice] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'general',
    tags: '',
    is_anonymous: false,
  })

  const loadQuestions = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getQuestions()
      setQuestions(data)
    } catch (err) {
      setError(err.message || 'Could not load questions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => loadQuestions(), 0)
    return () => window.clearTimeout(timer)
  }, [loadQuestions])

  function handleChange(event) {
    const { name, value, type, checked } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    try {
      setSubmitting(true)
      setError('')

      await createQuestion(form)

      setForm({
        title: '',
        description: '',
        category: 'general',
        tags: '',
        is_anonymous: false,
      })

      setShowForm(false)

      setNotice('Your question was submitted and will appear after moderation.')
      await loadQuestions()
    } catch (err) {
      setError(err.message || 'Could not submit your question.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="page-eyebrow">CampusConnect / Ask</p>
          <h1 className="page-title">
            Ask the community
          </h1>
          <p className="page-description">
            Have a question? Get guidance from students, alumni and faculty.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          {showForm ? 'Close form' : '+ Ask a question'}
        </button>
      </div>

      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm"
        >
          <h2 className="text-xl font-bold text-slate-900">
            Create a question
          </h2>

          <div>
            <label htmlFor="question-title" className="mb-2 block text-sm font-medium text-slate-700">
              Question title
            </label>
            <input
              id="question-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={250}
              placeholder="What would you like to know?"
              className="field-control"
            />
          </div>

          <div>
            <label htmlFor="question-description" className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="question-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              rows={4}
              placeholder="Add more details to explain your question..."
              className="field-control min-h-32 resize-y"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="question-category" className="mb-2 block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="question-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="field-control"
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="question-tags" className="mb-2 block text-sm font-medium text-slate-700">
                Tags
              </label>
              <input
                id="question-tags"
                name="tags"
                value={form.tags}
                onChange={handleChange}
                placeholder="e.g. DSA, placements, Java"
                className="field-control"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-600">
            <input
              type="checkbox"
              name="is_anonymous"
              checked={form.is_anonymous}
              onChange={handleChange}
              className="h-4 w-4"
            />
            Post this question anonymously
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary"
          >
            {submitting ? 'Submitting...' : 'Submit question'}
          </button>
        </form>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            Community questions
          </h2>
          <button
            onClick={loadQuestions}
            disabled={loading}
            className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-slate-500 py-8 text-center">
            Loading questions...
          </p>
        ) : questions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700" aria-hidden="true">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5a7.5 7.5 0 1 1 17-3Z" /><path d="M8 10h8M8 13h5" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-800">
              No questions yet
            </h3>
            <p className="text-slate-500 mt-2">
              Be the first to ask the community something.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((question) => (
              <article
                key={question.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                    {question.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(question.created_at).toLocaleDateString()}
                  </span>
                </div>

                <Link
  to={`/ask/questions/${question.id}`}
  className="text-lg font-bold text-slate-900 mt-4 block hover:text-blue-600"
>
  {question.title}
</Link>

                <p className="text-slate-600 mt-2 whitespace-pre-wrap">
                  {question.description}
                </p>

                <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-100">
                  <span className="text-sm text-slate-500">
                    Asked by {question.author_name}
                  </span>
                  {question.tags && (
                    <span className="text-xs text-slate-500">
                      #{question.tags}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AskPage
