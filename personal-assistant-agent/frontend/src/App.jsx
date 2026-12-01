import { useEffect, useRef, useState } from 'react'
import './App.css'

const suggestions = [
  { icon: '✦', title: 'Plan my day', prompt: 'Help me plan my day' },
  { icon: '↗', title: 'Write something', prompt: 'Help me write a friendly email' },
  { icon: '◎', title: 'Get organized', prompt: 'Give me a simple way to get organized' },
]

function previewReply(message) {
  const text = message.toLowerCase()
  if (text.includes('plan') || text.includes('day')) {
    return 'Let’s make your day feel manageable. Write down everything you need to do, choose the three most important things, and give each one a time slot. Remember to leave a little breathing room between tasks.'
  }
  if (text.includes('email') || text.includes('write')) {
    return 'Sure! Tell me who the message is for, what you want to say, and the tone you’d like. I can help you shape it into a clear, friendly draft.'
  }
  if (text.includes('organ')) {
    return 'Try a quick 10-minute reset: pick one small area, sort items into keep, move, and recycle piles, then put away just the things you use most. Small wins count.'
  }
  return 'Thanks for sharing that. I’m in preview mode right now, so my replies are examples. Once the AI service is connected, I’ll be able to help with your message for real.'
}

function App() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [apiOnline, setApiOnline] = useState(null)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef(null)
  const endRef = useRef(null)

  useEffect(() => {
    fetch('http://localhost:5000/api', { signal: AbortSignal.timeout(4000) })
      .then((response) => setApiOnline(response.ok))
      .catch(() => setApiOnline(false))
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  function sendMessage(value = draft) {
    const content = value.trim()
    if (!content) return
    setMessages((current) => [
      ...current,
      { id: `${Date.now()}-user`, role: 'user', content },
      { id: `${Date.now()}-assistant`, role: 'assistant', content: previewReply(content) },
    ])
    setDraft('')
    setCopied(false)
    inputRef.current?.focus()
  }

  async function copyMessage(content) {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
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
            <span className={`connection-dot ${apiOnline === false ? 'offline' : ''}`} />
            <div>
              <strong>{apiOnline === null ? 'Connecting…' : apiOnline ? 'Backend connected' : 'Backend offline'}</strong>
              <span>{apiOnline === true ? 'Ready on localhost:5000' : apiOnline === false ? 'Check the backend terminal' : 'Checking your local API'}</span>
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
          <div className="topbar-status"><span className="status-pulse" /> Personal Assistant <span className="preview-tag">PREVIEW</span></div>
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
                  <button className="suggestion-card" key={suggestion.title} onClick={() => sendMessage(suggestion.prompt)}>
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
                  <div className="message-content">
                    <span className="message-author">{message.role === 'user' ? 'You' : 'Mitra'}</span>
                    <p>{message.content}</p>
                    {message.role === 'assistant' && (
                      <button className="copy-button" onClick={() => copyMessage(message.content)} aria-label="Copy reply">
                        {copied ? '✓ Copied' : '▢ Copy'}
                      </button>
                    )}
                  </div>
                  {message.role === 'user' && <span className="user-avatar">A</span>}
                </article>
              ))}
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
              <span className="composer-hint">Preview replies are examples for now</span>
              <button className="send-button" type="submit" disabled={!draft.trim()} aria-label="Send message">↑</button>
            </div>
          </form>
          <p className="fine-print">Mitra is a work in progress. Double-check anything important.</p>
        </div>
      </section>
    </main>
  )
}

export default App
