'use client'

import Link from 'next/link'
import { useChat } from '@ai-sdk/react'
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import SiteLinks from '@/components/site/site-links'
import site from '@/components/site/site.module.css'
import { PRIMARY_MODEL_LABEL } from '@/lib/ai/models'
import type { ChatMetadata } from '@/lib/ai/answer'
import { linkCitations, resolveLink } from '@/lib/ai/links'
import styles from './chat.module.css'

const SUGGESTIONS = [
  'What AI projects has Yanpeng built?',
  'How does the RAG pipeline in Admitly work?',
  'What did Yanpeng work on before Instacart?',
  'Which open source bugs has Yanpeng fixed?',
  "What is Yanpeng's strongest project?",
]

type TextPart = { type: 'text'; text: string }

// The server sends sentences for visitors. Anything else is a browser message
// such as "Failed to fetch".
function describeError(error: Error): string {
  return /^(The |Too many|Please |That question)/.test(error.message)
    ? error.message
    : 'The chat could not be reached. Please check your connection and try again.'
}

function getTextFromMessage(parts: unknown): string {
  if (!Array.isArray(parts)) return ''
  return (parts as TextPart[])
    .filter(p => p.type === 'text')
    .map(p => p.text)
    .join('')
}

function Answer({ text, pages }: { text: string; pages: NonNullable<ChatMetadata['pages']> }) {
  return (
    <ReactMarkdown
      components={{
        a: ({ href, children }) => {
          const link = resolveLink(href, String(children), pages)
          if (!link) return <>{children}</>
          return link.external
            ? <a href={link.href} target="_blank" rel="noreferrer">{children}</a>
            : <Link href={link.href}>{link.text === String(children) ? children : link.text}</Link>
        },
      }}
    >
      {linkCitations(text, pages)}
    </ReactMarkdown>
  )
}

function PagesRead({ pages, allPages }: { pages: NonNullable<ChatMetadata['pages']>; allPages?: boolean }) {
  return (
    <details className={styles.pages}>
      <summary>
        {allPages ? `Read all ${pages.length} pages of this site` : `Read parts of ${pages.length} pages`}
      </summary>
      <ul>
        {pages.map(page => (
          <li key={`${page.kind}-${page.url}`}>
            <Link href={page.url}>{page.title}</Link>
          </li>
        ))}
      </ul>
    </details>
  )
}

export default function ChatPage() {
  const [conversationId] = useState(() => `chat_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`)
  const { messages, sendMessage, regenerate, status, error, clearError } = useChat({
    id: conversationId,
  })
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'

  const lastAssistant = messages.findLast(m => m.role === 'assistant')
  const lastMeta = lastAssistant?.metadata as ChatMetadata | undefined

  // The progress line is shown until the first word of the answer arrives.
  const inFlight = isLoading && messages.at(-1)?.role === 'assistant' ? lastAssistant : undefined
  const inFlightMeta = inFlight?.metadata as ChatMetadata | undefined
  const waiting = isLoading && !getTextFromMessage(inFlight?.parts)
  const progress = inFlightMeta
    ? [
        inFlightMeta.pages && `Read ${inFlightMeta.pages.length} pages.`,
        inFlightMeta.model
          ? `${inFlightMeta.fallback ? 'Trying' : 'Asking'} ${inFlightMeta.model}`
          : 'Writing the answer',
      ]
        .filter(Boolean)
        .join(' ')
    : 'Reading the site'

  useEffect(() => {
    if (messages.length > 0) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, error])

  const ask = (text: string) => {
    if (!text || isLoading) return
    if (error) clearError()
    sendMessage({ text }, { body: { conversationId } })
  }

  return (
    <div className={site.page}>
      <header className={site.side}>
        <div>
          <Link href="/" className={site.home}>
            Yanpeng Qi
          </Link>
          <h1 className={site.title}>Ask my AI</h1>
          <p className={site.intro}>
            It reads my profile, projects and posts, and answers from them. 也可以用中文提问。
          </p>
          <p className={`${site.intro} ${site.muted}`}>
            {lastMeta?.model ?? PRIMARY_MODEL_LABEL} writes the answers, so check what matters. Chats may be
            stored for up to 30 days.
            {lastMeta?.fallback && ' It took over because the first model did not answer.'}
          </p>
        </div>
        <SiteLinks current="/chat" />
      </header>

      <main className={`${site.main} ${styles.main}`}>
        <div className={styles.conversation}>
          {messages.length === 0 && (
            <ul className={styles.suggestions}>
              {SUGGESTIONS.map(text => (
                <li key={text}>
                  <button type="button" onClick={() => ask(text)}>
                    {text}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {messages.map(m => {
            const text = getTextFromMessage(m.parts)
            if (m.role === 'user') {
              return (
                <h2 key={m.id} className={styles.question}>
                  {text}
                </h2>
              )
            }
            if (!text) return null
            const meta = m.metadata as ChatMetadata | undefined
            return (
              <div key={m.id} className={styles.answer}>
                <div className="chat-markdown">
                  <Answer text={text} pages={meta?.pages ?? []} />
                </div>
                {meta?.pages && <PagesRead pages={meta.pages} allPages={meta.allPages} />}
              </div>
            )
          })}

          {waiting && (
            <p role="status" className={styles.progress}>
              {progress}
            </p>
          )}

          {error && (
            <div role="alert" className={styles.error}>
              <p>{describeError(error)}</p>
              <button type="button" onClick={() => regenerate({ body: { conversationId } })}>
                Try again
              </button>
            </div>
          )}
          <div ref={bottomRef} className={styles.bottom} />
        </div>

        <form
          className={styles.form}
          onSubmit={e => {
            e.preventDefault()
            const text = input.trim()
            if (!text || isLoading) return
            ask(text)
            setInput('')
          }}
        >
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about my work or projects"
            aria-label="Your question"
          />
          <button type="submit" disabled={isLoading || !input.trim()}>
            Ask
          </button>
        </form>
      </main>
    </div>
  )
}
