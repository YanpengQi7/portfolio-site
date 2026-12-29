import { APICallError } from 'ai'
import type { UIMessageChunk } from 'ai'
import { MockLanguageModelV3 } from 'ai/test'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answerWithFallback, ERROR_TEXT } from '@/lib/ai/answer'
import type { Candidate } from '@/lib/ai/provider'

type StreamPart = Awaited<ReturnType<MockLanguageModelV3['doStream']>>['stream'] extends ReadableStream<infer P> ? P : never

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
}

const words = (...texts: string[]): StreamPart[] => [
  { type: 'text-start', id: '1' },
  ...texts.map((delta): StreamPart => ({ type: 'text-delta', id: '1', delta })),
]
const finish = (unified: 'stop' | 'length' = 'stop'): StreamPart => ({
  type: 'finish',
  finishReason: { unified, raw: unified },
  usage,
})

/** `end: 'hang'` leaves the connection open without another byte. */
function streaming(parts: StreamPart[], end: 'close' | 'hang' = 'close') {
  return new MockLanguageModelV3({
    doStream: async () => ({
      stream: new ReadableStream<StreamPart>({
        start(controller) {
          parts.forEach(part => controller.enqueue(part))
          if (end === 'close') controller.close()
        },
      }),
    }),
  })
}

function failing(statusCode: number) {
  return new MockLanguageModelV3({
    doStream: async () => {
      throw new APICallError({
        message: `HTTP ${statusCode}`,
        url: 'https://model.test',
        requestBodyValues: {},
        statusCode,
        isRetryable: statusCode === 429 || statusCode >= 500,
      })
    },
  })
}

const neverConnects = () => new MockLanguageModelV3({ doStream: () => new Promise(() => {}) })
const works = (text = 'Hello from the backup.') => streaming([...words(text), finish()])

async function run(models: MockLanguageModelV3[], signal?: AbortSignal) {
  const chunks: UIMessageChunk[] = []
  const result = await answerWithFallback({
    candidates: models.map((model, i): Candidate => ({
      id: `m${i}`,
      label: `Model ${i}`,
      model,
      maxContextChars: 1000,
      maxHistoryChars: 1000,
      maxOutputTokens: 100,
    })),
    messages: [{ role: 'user', content: 'Hi' }],
    prepare: () => ({ system: 'test', pages: [], allPages: true }),
    writer: { write: chunk => void chunks.push(chunk as UIMessageChunk), merge: () => {}, onError: undefined },
    signal,
    firstTextMs: 60,
    stallMs: 60,
  })
  return {
    ...result,
    text: chunks.map(c => (c.type === 'text-delta' ? c.delta : '')).join(''),
    error: chunks.find(c => c.type === 'error')?.errorText,
    chunks,
  }
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('answerWithFallback', () => {
  it('uses the first model when it works', async () => {
    const second = works()
    const { text, model, outcome } = await run([works('Hello.'), second])
    expect({ text, model, outcome }).toEqual({ text: 'Hello.', model: 'Model 0', outcome: 'answered' })
    expect(second.doStreamCalls).toHaveLength(0)
  })

  it.each([
    ['429, out of quota', () => failing(429)],
    ['503, overloaded', () => failing(503)],
    ['404, retired model name', () => failing(404)],
    ['a connection that never answers', neverConnects],
    ['a stream that opens and stays silent', () => streaming([], 'hang')],
    ['an error inside the stream before any text', () => streaming([{ type: 'error', error: new Error('overloaded') }])],
    ['an empty answer that spent its tokens on thinking', () => streaming([finish('length')])],
  ])('moves to the next model after %s', async (_, broken) => {
    const { text, model, outcome, error, chunks } = await run([broken(), works()])
    expect({ text, model, outcome, error }).toEqual({
      text: 'Hello from the backup.',
      model: 'Model 1',
      outcome: 'answered',
      error: undefined,
    })
    expect(chunks).toContainEqual(expect.objectContaining({
      type: 'message-metadata',
      messageMetadata: expect.objectContaining({ model: 'Model 1', fallback: true }),
    }))
  })

  it('calls each model once and does not retry it', async () => {
    const broken = failing(503)
    await run([broken, works()])
    expect(broken.doStreamCalls).toHaveLength(1)
  })

  it.each([
    ['goes silent', () => streaming(words('The first half'), 'hang')],
    ['reports an error', () => streaming([...words('The first half'), { type: 'error', error: new Error('reset') }])],
  ])('keeps the text and says so when a model %s mid-answer', async (_, broken) => {
    const second = works()
    const { text, outcome, error } = await run([broken(), second])
    expect({ text, outcome, error }).toEqual({
      text: 'The first half',
      outcome: 'cut-off',
      error: ERROR_TEXT.cutOff,
    })
    expect(second.doStreamCalls).toHaveLength(0)
  })

  it('tells the visitor when an answer reached its length limit', async () => {
    const { text, outcome } = await run([streaming([...words('Long answer'), finish('length')])])
    expect(outcome).toBe('answered')
    expect(text).toContain('length limit')
  })

  it('names the quota only when every model is out of quota', async () => {
    expect((await run([failing(429), failing(429)])).error).toBe(ERROR_TEXT.quota)
    expect((await run([failing(429), failing(503)])).error).toBe(ERROR_TEXT.unavailable)
    expect((await run([])).error).toBe(ERROR_TEXT.unavailable)
  })

  it('stops when the visitor leaves', async () => {
    const visitor = new AbortController()
    const second = works()
    setTimeout(() => visitor.abort(), 10)
    const { outcome } = await run([neverConnects(), second], visitor.signal)
    expect(outcome).toBe('aborted')
    expect(second.doStreamCalls).toHaveLength(0)
  })
})
