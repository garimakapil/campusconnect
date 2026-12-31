import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  blockMessageUser,
  getAcceptedConnections,
  getConversationMessages,
  getConversations,
  reportMessageUser,
  sendConversationMessage,
  startConversation,
  unblockMessageUser,
} from '../../services/auth'

function Icon({ name, size = 18, className = '' }) {
  const base = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className }
  if (name === 'search') return <svg {...base}><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
  if (name === 'plus') return <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
  if (name === 'mail') return <svg {...base}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
  if (name === 'back') return <svg {...base}><path d="m15 18-6-6 6-6M9 12h11" /></svg>
  if (name === 'close') return <svg {...base}><path d="m18 6-12 12M6 6l12 12" /></svg>
  if (name === 'send') return <svg {...base}><path d="m21 3-7.2 18-3.5-7.3L3 10.2 21 3Z" /><path d="M10.3 13.7 21 3" /></svg>
  if (name === 'more') return <svg {...base}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>
  if (name === 'flag') return <svg {...base}><path d="M5 21V5m0 0c5-4 9 4 14 0v11c-5 4-9-4-14 0" /></svg>
  if (name === 'block') return <svg {...base}><circle cx="12" cy="12" r="9" /><path d="m5.6 5.6 12.8 12.8" /></svg>
  if (name === 'check') return <svg {...base}><path d="m5 12 4 4L19 6" /></svg>
  return <svg {...base}><path d="M4 12h16" /></svg>
}

function formatTime(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}

function formatDay(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value))
}

function initials(name) {
  return (name || 'Member').trim().slice(0, 1).toUpperCase()
}

function Avatar({ name, large = false }) {
  return <span className={'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 font-bold text-blue-700 ' + (large ? 'h-11 w-11 text-sm' : 'h-10 w-10 text-sm')} aria-hidden="true">{initials(name)}</span>
}

function MessagesPage() {
  const [searchParams] = useSearchParams()
  const requestedConversationId = Number(searchParams.get('conversation')) || null
  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [showConnections, setShowConnections] = useState(false)
  const [connections, setConnections] = useState([])
  const [connectionsLoading, setConnectionsLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [conversationSearch, setConversationSearch] = useState('')
  const [connectionSearch, setConnectionSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('inappropriate')
  const [reportDetails, setReportDetails] = useState('')
  const [reporting, setReporting] = useState(false)
  const bottomRef = useRef(null)
  const activeRef = useRef(null)

  useEffect(() => { activeRef.current = activeConversation }, [activeConversation])

  const refreshConversations = useCallback(async (preferredId) => {
    const data = await getConversations()
    const items = Array.isArray(data) ? data : data.results || []
    setError('')
    setConversations(items)
    if (preferredId) {
      const preferred = items.find((item) => item.id === preferredId)
      if (preferred) setActiveConversation(preferred)
    } else if (activeRef.current) {
      const refreshed = items.find((item) => item.id === activeRef.current.id)
      if (refreshed) setActiveConversation(refreshed)
    }
    return items
  }, [])

  useEffect(() => {
    let alive = true
    getConversations()
      .then((data) => {
        if (!alive) return
        const items = Array.isArray(data) ? data : data.results || []
        setConversations(items)
        const preferred = items.find((item) => item.id === requestedConversationId)
        if (preferred || items.length) setActiveConversation(preferred || items[0])
        setError('')
      })
      .catch((err) => alive && setError(err.message || 'Could not load conversations.'))
      .finally(() => alive && setLoading(false))
    const timer = window.setInterval(() => {
      getConversations().then((data) => {
        if (!alive) return
        const items = Array.isArray(data) ? data : data.results || []
        setConversations(items)
        const active = activeRef.current
        const refreshed = active && items.find((item) => item.id === active.id)
        if (refreshed) setActiveConversation(refreshed)
      }).catch(() => {})
    }, 5000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [requestedConversationId])

  const activeConversationId = activeConversation?.id

  useEffect(() => {
    if (!activeConversationId) return undefined
    let alive = true
    const conversationId = activeConversationId
    const refresh = async (initial = false) => {
      if (initial) setMessagesLoading(true)
      try {
        const data = await getConversationMessages(conversationId)
        if (alive) {
          setMessages(Array.isArray(data) ? data : data.results || [])
          setError('')
        }
      } catch (err) {
        if (alive && initial) setError(err.message || 'Could not load this conversation.')
      } finally {
        if (alive && initial) setMessagesLoading(false)
      }
    }
    refresh(true)
    const timer = window.setInterval(() => refresh(false), 2500)
    return () => { alive = false; window.clearInterval(timer) }
  }, [activeConversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  async function openNewMessage() {
    setShowConnections(true)
    setConnectionSearch('')
    setConnectionsLoading(true)
    setError('')
    try {
      const data = await getAcceptedConnections()
      setConnections(Array.isArray(data) ? data : data.results || [])
    } catch (err) {
      setError(err.message || 'Could not load your connections.')
    } finally {
      setConnectionsLoading(false)
    }
  }

  async function chooseConnection(person) {
    try {
      setError('')
      const conversation = await startConversation(person.user_id)
      const items = await refreshConversations(conversation.id)
      setActiveConversation(items.find((item) => item.id === conversation.id) || conversation)
      setShowConnections(false)
    } catch (err) {
      setError(err.message || 'Could not start a conversation.')
    }
  }

  async function handleSend(event) {
    event.preventDefault()
    const body = draft.trim()
    if (!body || !activeConversation || sending || activeConversation.blocked_by_me || activeConversation.blocked_me) return
    setSending(true)
    setError('')
    try {
      const created = await sendConversationMessage(activeConversation.id, body)
      setMessages((current) => current.some((message) => message.id === created.id) ? current : [...current, created])
      setDraft('')
      await refreshConversations(activeConversation.id)
    } catch (err) {
      setError(err.message || 'Your message could not be sent.')
    } finally {
      setSending(false)
    }
  }

  async function toggleBlock() {
    if (!activeConversation) return
    setError('')
    try {
      if (activeConversation.blocked_by_me) {
        await unblockMessageUser(activeConversation.other_user_id)
        setNotice('User unblocked. You can message each other if you are still connected.')
      } else {
        await blockMessageUser(activeConversation.other_user_id)
        setNotice('User blocked. They can no longer send you messages.')
      }
      setMenuOpen(false)
      await refreshConversations(activeConversation.id)
    } catch (err) {
      setError(err.message || 'Could not update the block setting.')
    }
  }

  async function submitReport(event) {
    event.preventDefault()
    if (!reportTarget || !activeConversation || reporting) return
    setReporting(true)
    setError('')
    try {
      await reportMessageUser({
        user_id: activeConversation.other_user_id,
        reason: reportReason,
        details: reportDetails,
        ...(reportTarget.messageId ? { message_id: reportTarget.messageId } : {}),
      })
      setReportTarget(null)
      setReportDetails('')
      setNotice('Report submitted. Thank you for helping keep CampusConnect safe.')
    } catch (err) {
      setError(err.message || 'Could not submit your report.')
    } finally {
      setReporting(false)
    }
  }

  const visibleConversations = conversations.filter((conversation) =>
    (conversation.other_username || '').toLowerCase().includes(conversationSearch.toLowerCase())
  )
  const visibleConnections = connections.filter((person) =>
    (person.username || '').toLowerCase().includes(connectionSearch.toLowerCase())
  )
  const blocked = activeConversation?.blocked_by_me || activeConversation?.blocked_me

  return (
    <section className="mx-auto flex h-[calc(100dvh-11.5rem)] min-h-[300px] max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:h-[calc(100dvh-8rem)] md:min-h-[440px] md:rounded-3xl">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-7">
        <div><p className="page-eyebrow">Your campus community</p><h1 className="page-title">Messages</h1></div>
        <button onClick={openNewMessage} className="btn-primary min-h-10 shrink-0 px-3 py-2 text-xs sm:px-4 sm:text-sm"><Icon name="plus" size={17} />New message</button>
      </header>

      {error && <div role="alert" className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-7">{error}</div>}
      {notice && <div role="status" className="mx-5 mt-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:mx-7"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss notification" className="rounded p-0.5 hover:bg-emerald-100"><Icon name="close" size={16} /></button></div>}

      <div className="grid min-h-0 flex-1 md:grid-cols-[320px_minmax(0,1fr)]">
        <aside className={(activeConversation ? 'hidden md:flex ' : 'flex ') + 'min-h-0 flex-col border-r border-slate-100 bg-slate-50/60'}>
          <div className="p-4"><label className="sr-only" htmlFor="conversation-search">Search conversations</label><div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-50"><Icon name="search" className="shrink-0 text-slate-400" /><input id="conversation-search" value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} placeholder="Search conversations" className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" /></div></div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            {loading ? <p className="px-3 py-8 text-center text-sm text-slate-500">Loading conversations...</p> : visibleConversations.length ? visibleConversations.map((conversation) => {
              const active = activeConversation?.id === conversation.id
              return <button key={conversation.id} onClick={() => { setActiveConversation(conversation); setNotice('') }} className={'mb-1 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ' + (active ? 'bg-blue-100/80' : 'hover:bg-white')}><Avatar name={conversation.other_username} /><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold text-slate-900">{conversation.other_username || 'Campus member'}</span><span className="shrink-0 text-[11px] text-slate-400">{conversation.last_message ? formatDay(conversation.last_message.created_at) : ''}</span></span><span className="mt-1 block truncate text-xs text-slate-500">{conversation.last_message?.body || 'Start the conversation'}</span></span>{(conversation.blocked_by_me || conversation.blocked_me) && <Icon name="block" size={15} className="text-slate-400" />}</button>
            }) : <div className="px-5 py-10 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Icon name="mail" size={22} /></span><p className="mt-4 text-sm font-semibold text-slate-800">No conversations yet</p><p className="mt-1 text-xs leading-5 text-slate-500">Start a conversation with one of your accepted connections.</p></div>}
          </div>
        </aside>

        <main className={(activeConversation ? 'flex ' : 'hidden md:flex ') + 'min-h-0 flex-col bg-white'}>
          {activeConversation ? <>
            <div className="relative flex h-[68px] shrink-0 items-center gap-3 border-b border-slate-100 px-4 sm:px-6"><button onClick={() => setActiveConversation(null)} className="mr-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Back to conversations"><Icon name="back" /></button><Avatar name={activeConversation.other_username} /><div className="min-w-0 flex-1"><h2 className="truncate text-sm font-semibold text-slate-900">{activeConversation.other_username || 'Campus member'}</h2><p className="mt-0.5 text-xs text-slate-500">{blocked ? 'Messaging paused' : 'Accepted connection'}</p></div><div className="relative"><button onClick={() => setMenuOpen((open) => !open)} aria-label="Conversation actions" aria-expanded={menuOpen} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><Icon name="more" /></button>{menuOpen && <div className="absolute right-0 top-11 z-20 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"><button onClick={toggleBlock} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"><Icon name="block" size={16} />{activeConversation.blocked_by_me ? 'Unblock user' : 'Block user'}</button><button onClick={() => { setReportTarget({}); setMenuOpen(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"><Icon name="flag" size={16} />Report user</button></div>}</div></div>
            {blocked && <div className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">{activeConversation.blocked_by_me ? 'You blocked this person. Unblock them to send messages.' : 'This person has blocked you. You cannot send messages.'}</div>}
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/50 px-4 py-6 sm:px-8"><div className="mx-auto flex max-w-3xl flex-col gap-3">{messagesLoading ? <p className="py-8 text-center text-sm text-slate-500">Loading messages...</p> : messages.length ? messages.map((message) => {
              const mine = Number(message.sender_id) === Number(activeConversation.current_user_id)
              return <div key={message.id} className={'group flex ' + (mine ? 'justify-end' : 'justify-start')}><div className={'relative max-w-[82%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ' + (mine ? 'rounded-br-md bg-blue-600 text-white' : 'rounded-bl-md border border-slate-100 bg-white text-slate-800')}><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p><p className={'mt-1 text-right text-[10px] ' + (mine ? 'text-blue-100' : 'text-slate-400')}>{formatTime(message.created_at)}</p>{!mine && <button onClick={() => setReportTarget({ messageId: message.id })} title="Report message" aria-label="Report message" className="absolute -right-9 top-1 rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"><Icon name="flag" size={15} /></button>}</div></div>
            }) : <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center text-center"><span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-50 text-blue-600"><Icon name="mail" size={27} /></span><h3 className="mt-4 text-base font-semibold text-slate-800">Say hello to {activeConversation.other_username || 'your connection'}</h3><p className="mt-1 max-w-xs text-sm text-slate-500">Your messages will appear here. Start with a quick hello.</p></div>}</div><div ref={bottomRef} /></div>
            <form onSubmit={handleSend} className="shrink-0 border-t border-slate-100 bg-white p-4 sm:px-6 sm:py-5"><div className="mx-auto flex max-w-3xl items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50"><label className="sr-only" htmlFor="message-draft">Write a message</label><textarea id="message-draft" rows="1" maxLength={5000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit() } }} placeholder={blocked ? 'Messaging is unavailable' : 'Write a message...'} disabled={blocked} className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed" /><button type="submit" disabled={!draft.trim() || sending || blocked} className="mb-0.5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300">{sending ? 'Sending...' : 'Send'}<Icon name="send" size={15} /></button></div><p className="mx-auto mt-2 max-w-3xl text-right text-[11px] text-slate-400">Enter to send. Shift + Enter for a new line.</p></form>
          </> : <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center md:flex"><span className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-600"><Icon name="mail" size={32} /></span><h2 className="mt-5 text-lg font-semibold text-slate-900">Your conversations, all in one place</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Choose a conversation or reach out to an accepted connection.</p><button onClick={openNewMessage} className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Start a conversation</button></div>}
        </main>
      </div>

      {showConnections && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowConnections(false) }}><section role="dialog" aria-modal="true" aria-labelledby="new-message-title" className="flex max-h-[min(680px,90vh)] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"><header className="flex items-start justify-between border-b border-slate-100 px-5 py-4"><div><h2 id="new-message-title" className="text-lg font-bold text-slate-900">New message</h2><p className="mt-1 text-sm text-slate-500">Choose an accepted connection to message.</p></div><button onClick={() => setShowConnections(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><Icon name="close" /></button></header><div className="border-b border-slate-100 p-4"><label className="sr-only" htmlFor="connection-search">Find a connection</label><div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-50"><Icon name="search" className="text-slate-400" /><input id="connection-search" autoFocus value={connectionSearch} onChange={(event) => setConnectionSearch(event.target.value)} placeholder="Find a connection" className="h-11 w-full text-sm outline-none" /></div></div><div className="min-h-0 flex-1 overflow-y-auto p-2">{connectionsLoading ? <p className="p-8 text-center text-sm text-slate-500">Loading connections...</p> : visibleConnections.length ? visibleConnections.map((person) => <button key={person.user_id} onClick={() => chooseConnection(person)} className="flex w-full items-center gap-3 rounded-2xl p-3 text-left hover:bg-slate-50"><Avatar name={person.username} /><span className="flex-1"><span className="block text-sm font-semibold text-slate-800">{person.username || 'Campus member'}</span><span className="mt-0.5 block text-xs text-slate-500">Accepted connection</span></span><Icon name="back" size={16} className="rotate-180 text-slate-400" /></button>) : <p className="p-8 text-center text-sm text-slate-500">No accepted connections found.</p>}</div></section></div>}

      {reportTarget && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setReportTarget(null) }}><form onSubmit={submitReport} role="dialog" aria-modal="true" aria-labelledby="report-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 id="report-title" className="text-lg font-bold text-slate-900">Report {reportTarget.messageId ? 'message' : 'user'}</h2><p className="mt-1 text-sm text-slate-500">Reports are reviewed by the CampusConnect team.</p></div><button type="button" onClick={() => setReportTarget(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close report form"><Icon name="close" /></button></div><label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="report-reason">Reason</label><select id="report-reason" value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"><option value="inappropriate">Inappropriate content</option><option value="harassment">Harassment or bullying</option><option value="spam">Spam</option><option value="other">Other</option></select><label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="report-details">Details (optional)</label><textarea id="report-details" rows="4" maxLength={2000} value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} placeholder="Add context for the review team..." className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setReportTarget(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button disabled={reporting} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">{reporting ? 'Submitting...' : 'Submit report'}</button></div></form></div>}
    </section>
  )
}

export default MessagesPage
