import type { ModelMessage, UIMessage } from 'ai'

const MAX_QUESTION_CHARS = 12_000 // the terminal can pipe a whole post into `ask`
const MAX_HISTORY_MESSAGES = 8
const MAX_HISTORY_CHARS = 6_000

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

  // Walk back from the question, so that a long chat keeps its newest turns.
  const history: typeof turns = []
  let chars = 0
  for (const turn of turns.slice(-1 - MAX_HISTORY_MESSAGES, -1).reverse()) {
    chars += turn.text.length
    if (chars > MAX_HISTORY_CHARS) break
    history.unshift(turn)
  }
  // Models expect the first message to come from the user.
  while (history[0]?.message.role === 'assistant') history.shift()

  return {
    uiMessages: turns.map(turn => turn.message),
    modelMessages: [...history, last].map(({ message, text }) => ({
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
