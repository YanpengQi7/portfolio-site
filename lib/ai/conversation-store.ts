import { createHash } from 'node:crypto'
import type { UIMessage } from 'ai'
import { redis, withDeadline } from '@/lib/ai/redis'
import { getMessageText } from '@/lib/ai/request'

const CONVERSATION_PREFIX = 'portfolio-site:conversation'
const CONVERSATION_INDEX_KEY = 'portfolio-site:conversations:recent'
const CONVERSATION_TTL_SECONDS = 60 * 60 * 24 * 30
const SAVE_DEADLINE_MS = 3_000

type SaveConversationInput = {
  conversationId: string
  ip: string
  messages: UIMessage[]
  model: string | null
  outcome: string
  lastUserText: string
}

function hashIdentifier(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 16)
}

function compactMessage(message: UIMessage) {
  return {
    id: message.id,
    role: message.role,
    text: getMessageText(message),
  }
}

/** Best effort: a visitor never waits for this, and never sees it fail. */
export async function saveConversation(input: SaveConversationInput): Promise<void> {
  if (!redis) return

  const now = new Date().toISOString()
  const key = `${CONVERSATION_PREFIX}:${input.conversationId}`
  const assistantMessage = input.messages.findLast(message => message.role === 'assistant')

  try {
    await withDeadline(
      redis
        .multi()
        .set(
          key,
          {
            id: input.conversationId,
            updatedAt: now,
            ipHash: hashIdentifier(input.ip),
            model: input.model,
            outcome: input.outcome,
            messageCount: input.messages.length,
            lastUserText: input.lastUserText,
            lastAssistantText: getMessageText(assistantMessage),
            messages: input.messages.map(compactMessage),
          },
          { ex: CONVERSATION_TTL_SECONDS },
        )
        .zadd(CONVERSATION_INDEX_KEY, { score: Date.now(), member: input.conversationId })
        .expire(CONVERSATION_INDEX_KEY, CONVERSATION_TTL_SECONDS)
        .exec(),
      SAVE_DEADLINE_MS,
    )
  } catch (error) {
    console.warn('[chat] could not save the conversation', error)
  }
}
