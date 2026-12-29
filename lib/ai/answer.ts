import { APICallError, streamText } from 'ai'
import type { ModelMessage, UIMessageStreamWriter } from 'ai'
import type { Candidate } from '@/lib/ai/provider'
import { trimHistory } from '@/lib/ai/request'
import type { ContextPage } from '@/lib/ai/retrieval'

export type ChatMetadata = {
  model?: string
  fallback?: boolean
  pages?: ContextPage[]
  /** True when every published page went to the model, not a selection. */
  allPages?: boolean
}

type Prepared = { system: string; pages: ContextPage[]; allPages: boolean }

type Options = {
  candidates: Candidate[]
  messages: ModelMessage[]
  /** Builds the prompt for one model, because the models take different amounts of text. */
  prepare: (candidate: Candidate) => Prepared
  writer: UIMessageStreamWriter
  signal?: AbortSignal
  /** How long a model may take to send its first word. */
  firstTextMs?: number
  /** How long a model may go silent in the middle of an answer. */
  stallMs?: number
}

export type AnswerResult = {
  model: string | null
  outcome: 'answered' | 'cut-off' | 'failed' | 'aborted'
}

const EMAIL = 'qyanpeng1995@gmail.com'

export const ERROR_TEXT = {
  quota: `The chat has used up its model quota for now. Please try again later, or email Yanpeng at ${EMAIL}.`,
  unavailable: `The AI models are not answering right now. Please try again in a minute, or email Yanpeng at ${EMAIL}.`,
  cutOff: 'The answer stopped early because the model stopped responding. Please try again.',
}

const LENGTH_NOTE = '\n\n*This answer reached its length limit. Ask a follow-up question for the rest.*'

const TIMED_OUT = Symbol('timed out')

/**
 * Streams an answer from the first model that produces one.
 *
 * A model can fail before its first word (quota, overload, retired name, no
 * answer at all). The visitor has seen nothing yet, so the next model takes
 * over. After the first word, switching would mix two answers, so a failure
 * keeps the text and says that it was cut off.
 */
export async function answerWithFallback({
  candidates,
  messages,
  prepare,
  writer,
  signal,
  firstTextMs = 10_000,
  stallMs = 10_000,
}: Options): Promise<AnswerResult> {
  writer.write({ type: 'start' })
  const statuses: Array<number | undefined> = []

  for (const [index, candidate] of candidates.entries()) {
    if (signal?.aborted) return { model: null, outcome: 'aborted' }

    const { system, pages, allPages } = prepare(candidate)
    const metadata: ChatMetadata = { model: candidate.label, fallback: index > 0, pages, allPages }
    writer.write({ type: 'message-metadata', messageMetadata: metadata })

    const startedAt = Date.now()
    const attempt = new AbortController()
    const textId = `text-${index}`
    let started = false

    try {
      const { fullStream } = streamText({
        model: candidate.model,
        system,
        messages: trimHistory(messages, candidate.maxHistoryChars),
        maxOutputTokens: candidate.maxOutputTokens,
        providerOptions: candidate.providerOptions,
        maxRetries: 0, // the next model is the retry
        abortSignal: signal ? AbortSignal.any([signal, attempt.signal]) : attempt.signal,
        onError: () => {}, // logged below
      })
      const reader = fullStream.getReader()
      const firstTextBy = startedAt + firstTextMs
      let finishReason: string | undefined

      while (true) {
        const wait = started ? stallMs : firstTextBy - Date.now()
        const next = await nextWithin(reader.read(), wait)
        if (next === TIMED_OUT) throw new Error(started ? 'went silent mid-answer' : 'no text in time')
        if (next.done) break

        const part = next.value
        if (part.type === 'error') throw part.error
        if (part.type === 'abort') break
        if (part.type === 'finish') finishReason = part.finishReason
        if (part.type !== 'text-delta' || !part.text) continue

        if (!started) {
          if (!part.text.trim()) continue
          started = true
          writer.write({ type: 'text-start', id: textId })
        }
        writer.write({ type: 'text-delta', id: textId, delta: part.text })
      }

      if (signal?.aborted) return { model: candidate.label, outcome: 'aborted' }
      if (!started) throw new Error(`empty answer (${finishReason ?? 'no finish reason'})`)

      if (finishReason === 'length') {
        writer.write({ type: 'text-delta', id: textId, delta: LENGTH_NOTE })
      }
      writer.write({ type: 'text-end', id: textId })
      writer.write({ type: 'finish' })
      return { model: candidate.label, outcome: 'answered' }
    } catch (error) {
      attempt.abort()
      if (signal?.aborted) return { model: candidate.label, outcome: 'aborted' }

      const status = APICallError.isInstance(error) ? error.statusCode : undefined
      statuses.push(status)
      console.warn('[chat] model failed', {
        model: candidate.id,
        status,
        reason: error instanceof Error ? error.message.slice(0, 300) : String(error),
        ms: Date.now() - startedAt,
        midAnswer: started,
      })

      if (started) {
        writer.write({ type: 'text-end', id: textId })
        writer.write({ type: 'error', errorText: ERROR_TEXT.cutOff })
        return { model: candidate.label, outcome: 'cut-off' }
      }
    }
  }

  if (candidates.length === 0) {
    console.error('[chat] no model configured. Set GOOGLE_GENERATIVE_AI_API_KEY or GROQ_API_KEY.')
  }
  const outOfQuota = statuses.length > 0 && statuses.every(status => status === 429)
  writer.write({ type: 'error', errorText: outOfQuota ? ERROR_TEXT.quota : ERROR_TEXT.unavailable })
  return { model: null, outcome: 'failed' }
}

async function nextWithin<T>(work: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<typeof TIMED_OUT>(resolve => {
    timer = setTimeout(() => resolve(TIMED_OUT), Math.max(0, ms))
  })
  try {
    return await Promise.race([work, timeout])
  } finally {
    clearTimeout(timer)
  }
}
