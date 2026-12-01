import { useEffect, useRef, useState } from 'react'
import './App.css'

const suggestions = [
  { icon: '✦', title: 'Plan my day', prompt: 'Help me plan my day' },
  { icon: '↗', title: 'Write something', prompt: 'Help me write a friendly email' },
  { icon: '◎', title: 'Get organized', prompt: 'Give me a simple way to get organized' },
]
const configuredApiUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
const pointsToLocalMachine = /^https?:\/\/(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])(?::\d+)?$/i.test(configuredApiUrl)
const API_BASE_URL = import.meta.env.PROD && pointsToLocalMachine
  ? ''
  : configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:5000' : '')

function App() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [apiOnline, setApiOnline] = useState(null)
  const [geminiReady, setGeminiReady] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const inputRef = useRef(null)
  const endRef = useRef(null)

  useEffect(() => {
    if (!API_BASE_URL) {
      setApiOnline(false)
      setGeminiReady(false)
      return
    }

    fetch(`${API_BASE_URL}/api`, { signal: AbortSignal.timeout(5000) })
      .then(async (response) => {
        const health = await response.json()
        setApiOnline(response.ok)
        setGeminiReady(response.ok && health.aiConfigured === true)
      })
      .catch(() => {
        setApiOnline(false)
        setGeminiReady(false)
      })
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isSending])

  async function sendMessage(value = draft) {
    const content = value.trim()
    if (!content || isSending) return
    const userMessage = { id: `${Date.now()}-user`, role: 'user', content }
    const conversation = [...messages, userMessage]
    setMessages(conversation)
    setDraft('')
    setCopiedMessageId(null)
    setIsSending(true)
    inputRef.current?.focus()

    try {
      if (!API_BASE_URL) {
        throw new Error('Backend URL is not configured. Set VITE_API_BASE_URL in the frontend deployment settings and redeploy.')
      }

      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversation.filter((message) => !message.isError).slice(-20).map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
        }),
        signal: AbortSignal.timeout(60_000),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Mitra could not reply. Please try again.')
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        content: data.reply,
      }])
    } catch (error) {
      const content = error.name === 'TypeError'
        ? 'I can’t reach the backend. Check the API URL and make sure the backend is deployed.'
        : error.name === 'TimeoutError'
          ? 'The reply took too long. Please try again.'
          : error.message
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant-error`,
        role: 'assistant',
        content,
        isError: true,
      }])
    } finally {
      setIsSending(false)
    }
  }

  async function copyMessage(content) {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedMessageId(content)
      window.setTimeout(() => setCopiedMessageId(null), 1600)
    } catch {
      setCopiedMessageId(null)
    }
  }

  function startNewChat() {
    setMessages([])
    setDraft('')
    inputRef.current?.focus()
  }

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Main menu">
        <a className="brand" href="#home" aria-label="Mitra home">
          <span className="brand-mark">m</span>
          <span className="brand-name">mitra<span>.</span></span>
        </a>

        <button className="new-chat" onClick={startNewChat}>
          <span className="plus-icon">＋</span> New chat
          <span className="shortcut">⌘ K</span>
        </button>

        <div className="sidebar-section">
          <p className="section-label">YOUR SPACE</p>
          <button className="nav-item active"><span>◈</span> Assistant</button>
        </div>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className={`connection-dot ${apiOnline === false || (apiOnline && !geminiReady) ? 'offline' : ''}`} />
            <div>
              <strong>{apiOnline === null ? 'Connecting…' : !apiOnline ? 'Backend offline' : geminiReady ? 'Gemini is ready' : 'Gemini key missing'}</strong>
              <span>{apiOnline ? (geminiReady ? 'AI replies are active' : 'Set GEMINI_API_KEY in backend') : apiOnline === false ? (API_BASE_URL ? 'Check backend URL or deployment' : 'Set VITE_API_BASE_URL in frontend deployment') : 'Checking the backend API'}</span>
            </div>
          </div>
          <button className="profile-button">
            <span className="avatar">A</span>
            <span className="profile-copy"><strong>Your workspace</strong><small>Personal assistant</small></span>
            <span className="profile-more">•••</span>
          </button>
        </div>
      </aside>

      <section className="workspace" id="home">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">m</span> mitra<span>.</span></div>
          <div className="topbar-status"><span className="status-pulse" /> Personal Assistant <span className="preview-tag">{geminiReady ? 'GEMINI LIVE' : 'SETUP'}</span></div>
          <button className="help-button" title="Help" aria-label="Help">?</button>
        </header>

        <div className={`conversation ${messages.length ? 'has-messages' : ''}`}>
          {messages.length === 0 ? (
            <div className="welcome-panel">
              <div className="welcome-orb"><span>✳</span></div>
              <p className="eyebrow">A LITTLE HELP, RIGHT WHEN YOU NEED IT</p>
              <h1>What’s on your<br /><span>mind today?</span></h1>
              <p className="welcome-copy">Your personal space to think things through,<br className="desktop-break" /> make a plan, or get a fresh start.</p>

              <div className="suggestion-grid">
                {suggestions.map((suggestion) => (
                  <button className="suggestion-card" key={suggestion.title} onClick={() => sendMessage(suggestion.prompt)} disabled={isSending}>
                    <span className="suggestion-icon">{suggestion.icon}</span>
                    <span>{suggestion.title}</span>
                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-list" aria-live="polite">
              {messages.map((message) => (
                <article className={`message-row ${message.role}`} key={message.id}>
                  {message.role === 'assistant' && <span className="message-avatar">✳</span>}
                  <div className={`message-content ${message.isError ? 'error' : ''}`}>
                    <span className="message-author">{message.role === 'user' ? 'You' : 'Mitra'}</span>
                    <p>{message.content}</p>
                    {message.role === 'assistant' && (
                      <button className="copy-button" onClick={() => copyMessage(message.content)} aria-label="Copy reply">
                        {copiedMessageId === message.content ? '✓ Copied' : '▢ Copy'}
                      </button>
                    )}
                  </div>
                  {message.role === 'user' && <span className="user-avatar">A</span>}
                </article>
              ))}
              {isSending && (
                <article className="message-row assistant" aria-label="Mitra is replying">
                  <span className="message-avatar">✳</span>
                  <div className="message-content"><span className="message-author">Mitra</span><p className="typing-indicator">Thinking…</p></div>
                </article>
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <div className="composer-area">
          <form className="composer" onSubmit={(event) => { event.preventDefault(); sendMessage() }}>
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="Message Mitra…"
              aria-label="Write a message"
              rows="1"
            />
            <div className="composer-footer">
              <span className="composer-hint">{isSending ? 'Mitra is thinking…' : geminiReady ? 'Replies powered by Gemini' : 'Add the Gemini key to enable replies'}</span>
              <button className="send-button" type="submit" disabled={!draft.trim() || isSending} aria-label="Send message">↑</button>
            </div>
          </form>
          <p className="fine-print">Gemini can make mistakes. Double-check anything important.</p>
        </div>
      </section>
    </main>
  )
}

export default App
