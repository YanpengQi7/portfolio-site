import { beforeEach, expect, it, vi } from 'vitest'
import { createRateLimiter } from '@/lib/ai/rate-limit'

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
  const check = createRateLimiter({ limit }, 10)
  const results = []
  for (let i = 0; i < 6; i++) results.push((await check('a')).success)
  expect(results).toEqual([true, true, true, true, true, false])
  expect((await check('b')).success).toBe(true)
})
