import type { ModelMessage, UIMessage } from 'ai'

const MAX_QUESTION_CHARS = 12_000 // the terminal can pipe a whole post into `ask`
const MAX_HISTORY_MESSAGES = 8

export type ChatRequest = {
  uiMessages: UIMessage[]
  modelMessages: ModelMessage[]
  question: string
  conversationId: string
}

export function getMessageText(message: { parts?: unknown } | undefined): string {
  if (!Array.isArray(message?.parts)) return ''
  return message.parts
    .map((part: unknown) => {
      const candidate = part as { type?: unknown; text?: unknown } | null
      return candidate?.type === 'text' && typeof candidate.text === 'string' ? candidate.text : ''
    })
    .join('')
    .trim()
}

/** Returns a sentence for the visitor when the body cannot be used. */
export function parseChatRequest(body: unknown): ChatRequest | string {
  const { messages, conversationId } = (body ?? {}) as { messages?: unknown; conversationId?: unknown }
  if (!Array.isArray(messages)) return 'The request has no messages.'

  // Keep only what visitors can really send: no system messages, no tools, no files.
  const turns = messages
    .filter((m): m is UIMessage => m?.role === 'user' || m?.role === 'assistant')
    .map(message => ({ message, text: getMessageText(message) }))
    .filter(turn => turn.text)

  const last = turns.at(-1)
  if (!last || last.message.role !== 'user') return 'Please type a question.'
  if (last.text.length > MAX_QUESTION_CHARS) return 'That question is too long. Please shorten it.'

  return {
    uiMessages: turns.map(turn => turn.message),
    modelMessages: turns.slice(-1 - MAX_HISTORY_MESSAGES).map(({ message, text }) => ({
      role: message.role as 'user' | 'assistant',
      content: text,
    })),
    question: last.text,
    conversationId:
      typeof conversationId === 'string' && /^[\w-]{1,80}$/.test(conversationId)
        ? conversationId
        : crypto.randomUUID(),
  }
}

/**
 * Fits a chat into what a model can take. The question always stays whole. Older
 * messages are kept from new to old, and the one that no longer fits is
 * shortened: "the third project" needs the start of a long answer.
 */
export function trimHistory(messages: ModelMessage[], maxChars: number): ModelMessage[] {
  const question = messages.at(-1)
  if (!question) return []

  const history: ModelMessage[] = []
  let left = maxChars
  for (const message of messages.slice(0, -1).reverse()) {
    if (left <= 0 || typeof message.content !== 'string') break
    const content = message.content.length > left ? `${message.content.slice(0, left)} […]` : message.content
    left -= content.length
    history.unshift({ ...message, content } as ModelMessage)
  }
  // Models expect the first message to come from the user.
  if (history[0]?.role === 'assistant') {
    history.unshift({ role: 'user', content: '(an earlier question)' })
  }
  return [...history, question]
}
