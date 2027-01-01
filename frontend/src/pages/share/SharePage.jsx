import CommunityHeader from '../../components/ui/CommunityHeader'
import CommunityAuthor from '../../components/ui/CommunityAuthor'

import { useCallback, useEffect, useState } from 'react'
import { useLocation, useOutletContext, useSearchParams } from 'react-router-dom'
import SaveButton from '../../components/ui/SaveButton'
import Reactions from '../../components/ui/Reactions'
import { getPosts, createPost } from '../../services/auth'

const postTypes = [
  { value: 'experience', label: 'Personal Experience' },
  { value: 'article', label: 'Article' },
  { value: 'career_advice', label: 'Career Advice' },
  { value: 'project', label: 'Project' },
  { value: 'achievement', label: 'Achievement' },
  { value: 'resource', label: 'Learning Resource' },
  { value: 'technical', label: 'Technical Post' },
  { value: 'college', label: 'College-related' },
]

function SharePage() {
  const { profile } = useOutletContext() || {}
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [posts, setPosts] = useState([])
  const [category, setCategory] = useState('all')
  const [composing, setComposing] = useState(() => searchParams.get('compose') === '1')
  const [postType, setPostType] = useState('experience')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!loading && location.hash.startsWith('#post-')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
    }
  }, [loading, location.hash])

  const loadPosts = useCallback(async () => {
    try {
      setError('')
      const data = await getPosts()
      setPosts(data)
    } catch {
      setError('Unable to load posts. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => loadPosts(), 0)
    return () => window.clearTimeout(timer)
  }, [loadPosts])

  async function handleSubmit(e) {
    e.preventDefault()

    if (!content.trim()) {
      setError('Please write something before publishing.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess(false)

    try {
      await createPost({
        post_type: postType,
        title: title.trim(),
        content: content.trim(),
      })

      setTitle('')
      setContent('')
      setPostType('experience')
      setSuccess(true)
      setComposing(false)
    } catch {
      setError('Unable to submit your post. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      <CommunityHeader kind="share" title="Share with your community" description="Ideas, experiences and conversations from across campus." action="Create a post" expanded={composing} onAction={() => setComposing(!composing)} />

      <div className={composing ? "surface-card p-5 sm:p-6" : "hidden"}>

        {composing && <form onSubmit={handleSubmit} className="mt-4 space-y-4">

          <div>
            <label htmlFor="post-type" className="mb-1 block text-sm font-medium text-slate-700">
              Post category
            </label>

            <select
              id="post-type"
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              className="field-control"
            >
              {postTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="post-title" className="mb-1 block text-sm font-medium text-slate-700">
              Title <span className="font-normal text-gray-400">(optional)</span>
            </label>

            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your post a title..."
              maxLength={255}
              className="field-control"
            />
          </div>

          <div>
            <label htmlFor="post-content" className="mb-1 block text-sm font-medium text-slate-700">
              What's on your mind?
            </label>

            <textarea
              id="post-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share something valuable with your community..."
              rows={6}
              required
              className="field-control min-h-36 resize-y"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>
          )}

          {success && (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              Your post has been submitted successfully! It will appear
              in the feed once approved.
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="btn-primary"
            >
              {submitting ? 'Submitting...' : 'Publish post'}
            </button>
          </div>
        </form>}
      </div>

      {success && <p role="status" className="storage-note">Your post was submitted for moderation.</p>}
      {/* Posts feed */}
      <div>
        <h2 className="feed-heading mb-4">
          Community posts
        </h2>

        <div className="community-filters" role="group" aria-label="Filter community posts">
          {[{ value: 'all', label: 'All posts' }, ...postTypes].map(type => <button key={type.value} type="button" aria-pressed={category === type.value} onClick={() => setCategory(type.value)}>{type.label}</button>)}
        </div>
        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading posts...
          </p>
        ) : posts.filter(post => category === 'all' || post.post_type === category).length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
            <h3 className="font-medium text-gray-800">
              No posts yet
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Be the first to share something with your community.
            </p>
          </div>
        ) : (
          <div className="community-stream">
            {posts.filter(post => category === 'all' || post.post_type === category).map((post) => (
              <article
                key={post.id}
                id={'post-' + post.id}
                className="surface-card editorial-card community-entry share-entry"
              >
                <div className="entry-topline">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {postTypes.find((type) => type.value === post.post_type)?.label
                      || post.post_type}
                  </span>

                  <span className="text-xs text-gray-400">
                    {formatDate(post.created_at)}
                  </span>
                </div>

                {post.title && (
                  <h3 className="mt-3 text-lg font-semibold text-gray-900">
                    {post.title}
                  </h3>
                )}

                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-gray-700">
                  {post.content}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                  <CommunityAuthor name={post.author_name} prefix="Shared by" />
                  <SaveButton username={profile?.username} item={{ key: 'post:' + post.id, kind: 'Post', title: post.title || 'Community post', href: '/share#post-' + post.id }} />
                </div>
                <Reactions kind="post" id={post.id} />
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default SharePage
