import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'
import type { LanguageModel, streamText } from 'ai'
import { CHAT_MODELS } from '@/lib/ai/models'

export type Candidate = {
  id: string
  label: string
  model: LanguageModel
  /** How much site text fits next to the question. */
  maxContextChars: number
  /** How much of the earlier chat fits. */
  maxHistoryChars: number
  /** Thinking tokens count toward this limit too, so it must leave room for them. */
  maxOutputTokens: number
  providerOptions?: Parameters<typeof streamText>[0]['providerOptions']
}

// The free Gemini tier takes 250,000 input tokens a minute. All published pages
// together are about 35,000.
const GEMINI_LIMITS = { maxContextChars: 200_000, maxHistoryChars: 40_000, maxOutputTokens: 4_000 }
// The free Groq tier takes 8,000 tokens a minute, question and answer included.
const GROQ_LIMITS = { maxContextChars: 16_000, maxHistoryChars: 4_000, maxOutputTokens: 1_500 }

// Visitors wait for the first word, so the models think as little as they allow.
// With 'low', Flash-Lite could take more than 8 seconds to start. Gemini 2.5 has
// no thinking levels.
const THINKING: Partial<Record<string, 'minimal' | 'low'>> = {
  'gemini-3.5-flash-lite': 'minimal',
  'gemini-3.8-flash': 'low',
}

/** Every model that has a key, in the order to try them. */
export function getCandidates(): Candidate[] {
  const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY
  const groqKey = process.env.GROQ_API_KEY
  const google = googleKey ? createGoogleGenerativeAI({ apiKey: googleKey }) : null
  const groq = groqKey ? createGroq({ apiKey: groqKey }) : null

  return CHAT_MODELS.flatMap((entry): Candidate[] => {
    if (entry.provider === 'google') {
      if (!google) return []
      const thinkingLevel = THINKING[entry.id]
      return [{
        ...entry,
        model: google(entry.id),
        ...GEMINI_LIMITS,
        providerOptions: thinkingLevel && { google: { thinkingConfig: { thinkingLevel } } },
      }]
    }
    if (!groq) return []
    return [{
      ...entry,
      model: groq(entry.id),
      ...GROQ_LIMITS,
      providerOptions: { groq: { reasoningEffort: 'low' } },
    }]
  })
}
