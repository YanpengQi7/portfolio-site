import { beforeEach, expect, it, vi } from 'vitest'
import { createRateLimiter, describeWait } from '@/lib/ai/rate-limit'

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

it('uses the shared count when Redis works', async () => {
  const check = createRateLimiter({ limit: async () => ({ success: false, limit: 5, remaining: 0, reset: 1 }) })
  expect((await check('a')).success).toBe(false)
})

it.each([
  ['throws', () => Promise.reject(new Error('database was removed'))],
  ['never answers', () => new Promise<never>(() => {})],
])('still lets visitors in, and still counts, when Redis %s', async (_, limit) => {
  const check = createRateLimiter({ limit }, undefined, 10)
  const results = []
  for (let i = 0; i < 6; i++) results.push((await check('a')).success)
  expect(results).toEqual([true, true, true, true, true, false])
  expect((await check('b')).success).toBe(true)
})

it('keeps counting over the whole window of a longer rule', async () => {
  vi.useFakeTimers()
  try {
    const check = createRateLimiter(null, { limit: 2, windowMs: 24 * 60 * 60_000 })
    await check('a')
    vi.advanceTimersByTime(60 * 60_000)
    await check('a')
    expect((await check('a')).success).toBe(false)
    vi.advanceTimersByTime(23 * 60 * 60_000)
    expect((await check('a')).success).toBe(true)
  } finally {
    vi.useRealTimers()
  }
})

it.each([
  [1, '1 second '],
  [45, '45 seconds'],
  [130, '3 minutes'],
  [7200, '2 hours'],
])('says how long to wait: %i seconds', (seconds, text) => {
  expect(describeWait(seconds)).toContain(text)
})
