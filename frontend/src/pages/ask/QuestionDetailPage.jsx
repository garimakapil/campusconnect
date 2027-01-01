
import AppPageHeader from '../../components/ui/AppPageHeader'
import { useCallback, useEffect, useState } from 'react'
import Reactions from '../../components/ui/Reactions'
import Votes from '../../components/ui/Votes'
import { Link, useParams } from 'react-router-dom'
import {
  getQuestions,
  getAnswers,
  createAnswer,
  acceptAnswer,
  getComments,
  createComment,
} from '../../services/auth'

function QuestionDetailPage() {
  const { questionId } = useParams()

  const [question, setQuestion] = useState(null)
  const [answers, setAnswers] = useState([])
  const [commentsByAnswer, setCommentsByAnswer] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [commentMessages, setCommentMessages] = useState({})
  const [answerText, setAnswerText] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(null)
  const [acceptingId, setAcceptingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPage = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const questions = await getQuestions()
      const foundQuestion = questions.find(
        (item) => item.id === Number(questionId)
      )

      if (!foundQuestion) {
        setQuestion(null)
        setError('Question not found.')
        return
      }

      setQuestion(foundQuestion)

      const answerData = await getAnswers(questionId)
      setAnswers(answerData)

      const commentResults = await Promise.all(
        answerData.map(async (answer) => {
          const comments = await getComments(answer.id)
          return [answer.id, comments]
        })
      )

      setCommentsByAnswer(Object.fromEntries(commentResults))
    } catch (err) {
      setError(err.message || 'Could not load this question.')
    } finally {
      setLoading(false)
    }
  }, [questionId])

  useEffect(() => {
    const timer = window.setTimeout(() => loadPage(), 0)
    return () => window.clearTimeout(timer)
  }, [loadPage])

  async function handleSubmit(event) {
    event.preventDefault()

    if (!answerText.trim()) return

    try {
      setSubmitting(true)
      setError('')
      setMessage('')

      await createAnswer(questionId, answerText.trim())

      setAnswerText('')
      setMessage('Your answer has been submitted for moderation.')
    } catch (err) {
      setError(err.message || 'Could not submit your answer.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAcceptAnswer(answerId) {
    try {
      setAcceptingId(answerId)
      setError('')
      await acceptAnswer(answerId)
      await loadPage()
    } catch (err) {
      setError(err.message || 'Could not accept this answer.')
    } finally {
      setAcceptingId(null)
    }
  }

  async function handleSubmitComment(event, answerId) {
    event.preventDefault()

    const content = (commentDrafts[answerId] || '').trim()
    if (!content) return

    try {
      setSubmittingComment(answerId)
      setError('')

      await createComment(answerId, content)

      setCommentDrafts((previous) => ({
        ...previous,
        [answerId]: '',
      }))

      setCommentMessages((previous) => ({
        ...previous,
        [answerId]: 'Your comment has been submitted for moderation.',
      }))
    } catch (err) {
      setError(err.message || 'Could not submit your comment.')
    } finally {
      setSubmittingComment(null)
    }
  }

  if (loading) {
    return <p role="status" className="surface-card p-8 text-center text-sm text-slate-500">Loading question...</p>
  }

  if (!question) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">{error || 'Question not found.'}</p>
        <Link to="/ask" className="text-blue-600">
          <span aria-hidden="true">←</span> Back to Ask
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AppPageHeader kind="ask" title="Question discussion" description="Read the question and exchange guidance with the community." />
      <Link
        to="/ask"
        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
      >
        <span aria-hidden="true">←</span> Back to questions
      </Link>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <article className="surface-card p-5 sm:p-7">
        <span className="text-xs font-semibold uppercase text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
          {question.category}
        </span>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
          {question.title}
        </h1>

        <p className="text-slate-600 mt-4 whitespace-pre-wrap leading-7">
          {question.description}
        </p>

        <div className="border-t border-slate-100 mt-6 pt-4 flex justify-between text-sm text-slate-500">
          <span>Asked by {question.author_name}</span>
          <span>{new Date(question.created_at).toLocaleDateString()}</span>
        </div>
        <Reactions kind="question" id={question.id} />
        <Votes kind="question" id={question.id} />
      </article>

      <section className="surface-card p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 mb-4">
          Your answer
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            id="question-answer"
            aria-label="Your answer"
            value={answerText}
            onChange={(event) => setAnswerText(event.target.value)}
            rows={5}
            required
            placeholder="Share your knowledge or experience..."
            className="field-control min-h-32 resize-y"
          />

          <button
            type="submit"
            disabled={submitting || !answerText.trim()}
            className="btn-primary"
          >
            {submitting ? 'Submitting...' : 'Submit answer'}
          </button>
        </form>

        {message && (
          <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {message}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold text-slate-900 mb-4">
          Answers ({answers.length})
        </h2>

        {answers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <p className="text-slate-700 font-medium">No answers yet</p>
            <p className="text-slate-500 text-sm mt-2">
              Be the first to help answer this question.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {answers.map((answer) => (
              <article
                key={answer.id}
                className="surface-card p-5 sm:p-6"
              >
                <div className="flex justify-between items-center gap-3">
                  <span className="font-semibold text-slate-800">
                    {answer.author_name}
                  </span>

                  {answer.is_accepted && (
                    <span className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-full">
                      Accepted answer
                    </span>
                  )}

                  {answer.can_accept && !answer.is_accepted && (
                    <button
                      onClick={() => handleAcceptAnswer(answer.id)}
                      disabled={acceptingId === answer.id}
                      className="btn-primary min-h-10 px-3 py-2 text-xs"
                    >
                      {acceptingId === answer.id ? 'Accepting...' : 'Accept answer'}
                    </button>
                  )}
                </div>

                <p className="text-slate-600 mt-4 whitespace-pre-wrap leading-7">
                  {answer.content}
                </p>

                <p className="text-xs text-slate-400 mt-4">
                  {new Date(answer.created_at).toLocaleDateString()}
                </p>
                <Reactions kind="answer" id={answer.id} />
                <Votes kind="answer" id={answer.id} />

                {/* Comments section */}
                <div className="border-t border-slate-100 mt-5 pt-5">
                  <h3 className="font-semibold text-slate-800 mb-3">
                    Comments ({(commentsByAnswer[answer.id] || []).length})
                  </h3>

                  <div className="space-y-3 mb-4">
                    {(commentsByAnswer[answer.id] || []).length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No comments yet.
                      </p>
                    ) : (
                      (commentsByAnswer[answer.id] || []).map((comment) => (
                        <div
                          key={comment.id}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                        >
                          <p className="text-sm font-semibold text-slate-700">
                            {comment.author_name}
                          </p>
                          <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                            {comment.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={(event) =>
                      handleSubmitComment(event, answer.id)
                    }
                    className="space-y-2"
                  >
                    <textarea
                      aria-label={`Comment on ${answer.author_name}'s answer`}
                      value={commentDrafts[answer.id] || ''}
                      onChange={(event) =>
                        setCommentDrafts((previous) => ({
                          ...previous,
                          [answer.id]: event.target.value,
                        }))
                      }
                      rows={2}
                      placeholder="Write a comment..."
                      className="field-control min-h-20 resize-y"
                    />

                    <button
                      type="submit"
                      disabled={
                        submittingComment === answer.id ||
                        !(commentDrafts[answer.id] || '').trim()
                      }
                      className="btn-secondary min-h-10 px-3 py-2 text-xs"
                    >
                      {submittingComment === answer.id
                        ? 'Submitting...'
                        : 'Add comment'}
                    </button>
                  </form>

                  {commentMessages[answer.id] && (
                    <p role="status" className="mt-2 text-sm text-emerald-700">
                      {commentMessages[answer.id]}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default QuestionDetailPage
