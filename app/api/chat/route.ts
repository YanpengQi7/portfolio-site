import { after } from 'next/server'
import { createUIMessageStream, createUIMessageStreamResponse } from 'ai'
import type { UIMessage } from 'ai'
import { answerWithFallback } from '@/lib/ai/answer'
import type { AnswerResult } from '@/lib/ai/answer'
import { getCandidates } from '@/lib/ai/provider'
import { checkChatRateLimit, getClientIp } from '@/lib/ai/rate-limit'
import { saveConversation } from '@/lib/ai/conversation-store'
import { parseChatRequest } from '@/lib/ai/request'
import { buildContext, loadPages } from '@/lib/ai/retrieval'
import { buildSystemPrompt } from '@/lib/ai/system-prompt'

export const maxDuration = 60

export async function POST(req: Request) {
  const ip = getClientIp(req)
  const rateLimit = await checkChatRateLimit(ip)

  if (!rateLimit.success) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))
    return new Response(
      `Too many questions in one minute. Please wait about ${retryAfterSeconds} seconds and try again.`,
      { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
    )
  }

  const parsed = parseChatRequest(await req.json().catch(() => null))
  if (typeof parsed === 'string') return new Response(parsed, { status: 400 })
  const { uiMessages, modelMessages, question, conversationId } = parsed

  const pages = await loadPages()
  // A follow-up such as "how does it work?" needs the words of the last questions too.
  const query = modelMessages
    .filter(message => message.role === 'user')
    .slice(-3)
    .map(message => message.content)
    .join('\n')

  let result: AnswerResult = { model: null, outcome: 'aborted' }
  let finalMessages: UIMessage[] = uiMessages

  const stream = createUIMessageStream({
    originalMessages: uiMessages,
    execute: async ({ writer }) => {
      result = await answerWithFallback({
        candidates: getCandidates(),
        messages: modelMessages,
        prepare: ({ maxContextChars }) => {
          const context = buildContext(pages, query, maxContextChars)
          return {
            system: buildSystemPrompt(context.text, context.allPages),
            pages: context.pages,
            allPages: context.allPages,
          }
        },
        writer,
        signal: req.signal,
      })
    },
    onError: error => {
      console.error('[chat] stream failed', error)
      return 'The chat ran into a problem. Please try again.'
    },
    onFinish: ({ messages }) => {
      finalMessages = messages
    },
  })

  // Runs after the last byte is sent, so a slow Redis cannot hold up the answer.
  after(() =>
    saveConversation({
      conversationId,
      ip,
      messages: finalMessages,
      model: result.model,
      outcome: result.outcome,
      lastUserText: question,
    }),
  )

  return createUIMessageStreamResponse({ stream })
}
