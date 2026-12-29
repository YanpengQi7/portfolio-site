'use client'

import Link from 'next/link'
import { useChat } from '@ai-sdk/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useRef, useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { PRIMARY_MODEL_LABEL } from '@/lib/ai/models'
import type { ChatMetadata } from '@/lib/ai/answer'
import { linkCitations, resolveLink } from '@/lib/ai/links'

const SUGGESTIONS = [
  { text: "What AI projects has Yanpeng built?", icon: "🤖" },
  { text: "How does the RAG pipeline in Admitly work?", icon: "🔍" },
  { text: "What did Yanpeng work on before Instacart?", icon: "☁️" },
  { text: "Tell me about the AI Financial Agent", icon: "📈" },
  { text: "What makes Yanpeng a strong hire?", icon: "⚡" },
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

const KIND_COLORS: Record<string, string> = {
  project: 'text-purple-300 border-purple-400/30 bg-purple-400/5',
  profile: 'text-cyan-300 border-cyan-400/30 bg-cyan-400/5',
  skills: 'text-green-300 border-green-400/30 bg-green-400/5',
  blog: 'text-amber-300 border-amber-400/30 bg-amber-400/5',
}

function ModelBadge({ meta }: { meta?: ChatMetadata }) {
  const isFallback = Boolean(meta?.fallback)
  return (
    <div
      className={cn(
        'flex items-center gap-2 text-xs glass px-3 py-1.5 rounded-full border transition-colors',
        isFallback ? 'text-amber-200 border-amber-400/30' : 'text-muted-foreground border-cyan-400/30',
      )}
      title={isFallback ? 'The first model did not answer, so another one took over' : 'First model'}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse', isFallback ? 'bg-amber-400' : 'bg-green-400')} />
      <span className="font-medium">{meta?.model ?? PRIMARY_MODEL_LABEL}</span>
      {isFallback && (
        <>
          <span className="opacity-40">·</span>
          <span className="text-amber-300 font-medium">fallback</span>
        </>
      )}
    </div>
  )
}

type TraceStage = {
  id: string
  label: string
  status: 'done' | 'active' | 'pending'
}

function ThinkingTrace({
  stages,
}: {
  stages: TraceStage[]
}) {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 glass border border-cyan-500/30 text-sm">
        🤖
      </div>
      <div className="glass border border-white/5 rounded-2xl rounded-bl-sm px-4 py-3 min-w-[240px]">
        <ul className="space-y-1.5">
          {stages.map(stage => (
            <li
              key={stage.id}
              className={cn(
                'flex items-center gap-2 text-xs font-mono transition-all',
                stage.status === 'done' && 'text-muted-foreground',
                stage.status === 'active' && 'text-cyan-300',
                stage.status === 'pending' && 'text-muted-foreground/40',
              )}
            >
              <span className="w-3 flex justify-center">
                {stage.status === 'done' && (
                  <svg className="w-3 h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {stage.status === 'active' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                )}
                {stage.status === 'pending' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white/10" />
                )}
              </span>
              <span className={stage.status === 'active' ? 'animate-pulse' : ''}>
                {stage.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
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

function PagesPanel({ pages, allPages }: { pages: NonNullable<ChatMetadata['pages']>; allPages?: boolean }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="mt-2 text-xs">
      <button
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full glass border border-white/10 text-muted-foreground hover:text-white hover:border-cyan-400/30 transition-all"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
        <span>
          {allPages ? `Read all ${pages.length} pages of this site` : `Read parts of ${pages.length} pages`}
        </span>
        <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <ul className="mt-2 flex flex-wrap gap-1.5 animate-fade-up">
          {pages.map(page => (
            <li key={`${page.kind}-${page.url}`}>
              <Link href={page.url} className={cn('inline-block rounded-lg border px-2 py-1 hover:brightness-125', KIND_COLORS[page.kind])}>
                {page.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function ChatPage() {
  const [conversationId] = useState(() => `chat_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`)
  const { messages, sendMessage, regenerate, status, error, clearError } = useChat({
    id: conversationId,
  })
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'

  const lastAssistant = messages.findLast(m => m.role === 'assistant')
  const lastMeta = lastAssistant?.metadata as ChatMetadata | undefined

  // Thinking trace: shown until the first word of the answer arrives.
  const inFlight = isLoading && messages.at(-1)?.role === 'assistant' ? lastAssistant : undefined
  const inFlightMeta = inFlight?.metadata as ChatMetadata | undefined
  const showTrace = isLoading && !getTextFromMessage(inFlight?.parts)
  const traceStages: TraceStage[] = [
    {
      id: 'read',
      label: inFlightMeta?.pages ? `Read ${inFlightMeta.pages.length} pages` : 'Reading the site',
      status: inFlightMeta ? 'done' : 'active',
    },
    {
      id: 'answer',
      label: inFlightMeta?.model
        ? `${inFlightMeta.fallback ? 'Trying' : 'Asking'} ${inFlightMeta.model}`
        : 'Writing the answer',
      status: inFlightMeta ? 'active' : 'pending',
    },
  ]

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, error])

  const submit = () => {
    const text = input.trim()
    if (!text || isLoading) return
    if (error) clearError()
    sendMessage({ text }, { body: { conversationId } })
    setInput('')
  }

  return (
    <main className="h-screen bg-background flex flex-col overflow-hidden">

      {/* Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[500px] h-[400px] rounded-full animate-glow"
          style={{ background: 'radial-gradient(circle, oklch(0.72 0.18 210 / 8%) 0%, transparent 70%)' }} />
        <div className="animate-ambient absolute bottom-12 right-[-10rem] h-[360px] w-[360px] rounded-full blur-2xl"
          style={{ background: 'radial-gradient(circle, oklch(0.82 0.13 280 / 8%) 0%, transparent 70%)' }} />
        <div className="absolute inset-0 dot-bg opacity-15" />
      </div>

      {/* Nav */}
      <nav className="relative z-50 border-b border-white/5 backdrop-blur-md bg-background/60 flex-shrink-0">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-bold text-lg shimmer-text">YQ</Link>
          <ModelBadge meta={lastMeta} />
        </div>
      </nav>

      {/* Chat area */}
      <div className="relative flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-8">

          {/* Empty state */}
          {messages.length === 0 && (
            <div className="animate-fade-up text-center mb-10">
              <div className="text-4xl mb-4 animate-float inline-block">🤖</div>
              <h1 className="text-2xl font-bold text-white mb-2">Ask me anything</h1>
              <p className="text-muted-foreground text-sm mb-8">
                It reads Yanpeng&apos;s profile, projects and posts, and answers from them. 也可以用中文提问。
              </p>
              <div className="grid gap-2 max-w-md mx-auto">
                {SUGGESTIONS.map((s, i) => (
                  <button
                    key={s.text}
                    onClick={() => sendMessage({ text: s.text }, { body: { conversationId } })}
                    className={`animate-fade-up delay-${(i + 1) * 100} w-full text-left px-4 py-3 rounded-xl glass border border-white/5 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all text-sm text-muted-foreground hover:text-white group flex items-center gap-3`}
                  >
                    <span className="text-base group-hover:scale-110 transition-transform">{s.icon}</span>
                    {s.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="space-y-5">
            {messages.map(m => {
              const text = getTextFromMessage(m.parts)
              if (!text && m.role === 'assistant') return null
              const isUser = m.role === 'user'
              const meta = m.metadata as ChatMetadata | undefined

              return (
                <div key={m.id}
                  className={`flex gap-3 animate-fade-up ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 glass border border-cyan-500/30 text-sm">
                      🤖
                    </div>
                  )}
                  <div className={`flex flex-col max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
                    <div className={cn(
                      'rounded-2xl px-4 py-3 text-sm leading-relaxed',
                      isUser
                        ? 'bg-cyan-500 text-black font-medium rounded-br-sm'
                        : 'glass border border-white/5 text-foreground rounded-bl-sm chat-markdown'
                    )}>
                      {isUser ? text : <Answer text={text} pages={meta?.pages ?? []} />}
                    </div>
                    {!isUser && meta?.pages && <PagesPanel pages={meta.pages} allPages={meta.allPages} />}
                  </div>
                  {isUser && (
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center flex-shrink-0 mt-0.5 text-sm">
                      👤
                    </div>
                  )}
                </div>
              )
            })}

            {/* Thinking trace (replaces plain typing dots) */}
            {showTrace && <ThinkingTrace stages={traceStages} />}

            {error && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                <span className="min-w-0 flex-1">{describeError(error)}</span>
                <button
                  onClick={() => regenerate({ body: { conversationId } })}
                  className="flex-shrink-0 rounded-lg border border-red-300/30 px-3 py-1.5 font-medium hover:bg-red-500/20 transition-colors"
                >
                  Try again
                </button>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>
      </div>

      {/* Input bar */}
      <div className="relative flex-shrink-0 border-t border-white/5 bg-background/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <form
            onSubmit={e => { e.preventDefault(); submit() }}
            className="chat-input-shell flex gap-3 items-center rounded-2xl">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
              placeholder="Ask about my experience, projects, or skills..."
              className="relative z-10 flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-all"
              disabled={isLoading}
            />
            <Button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="magnetic-button relative z-10 rounded-xl h-11 w-11 bg-cyan-500 hover:bg-cyan-400 text-black disabled:opacity-30 disabled:cursor-not-allowed transition-all hover:scale-105 shadow-lg shadow-cyan-500/25 flex-shrink-0 p-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </Button>
          </form>
          <p className="text-xs text-muted-foreground/60 text-center mt-2">
            Answers come from the text on this site. An AI model writes them, so check what matters.
          </p>
        </div>
      </div>
    </main>
  )
}
