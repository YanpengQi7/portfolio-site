import { Ratelimit } from '@upstash/ratelimit'
import { redis, withDeadline } from '@/lib/ai/redis'

const RATE_LIMIT = 5
const WINDOW_MS = 60_000
const REDIS_DEADLINE_MS = 1_000
const MAX_LOCAL_ENTRIES = 5_000

export type RateLimitResult = {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

type SharedLimiter = { limit(identifier: string): Promise<RateLimitResult> }

const upstash: SharedLimiter | null = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(RATE_LIMIT, '1 m'),
      prefix: 'portfolio-site:chat',
    })
  : null

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const [firstIp] = forwardedFor.split(',')
    if (firstIp) return firstIp.trim()
  }

  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp.trim()

  return 'anonymous'
}

/**
 * Counts in Redis. When Redis is missing, broken or silent, it counts in this
 * server's memory instead: visitors can still chat, and the model quota still
 * has some protection.
 */
export function createRateLimiter(shared: SharedLimiter | null, deadlineMs = REDIS_DEADLINE_MS) {
  const seen = new Map<string, number[]>()

  function checkLocally(identifier: string, now: number): RateLimitResult {
    if (seen.size > MAX_LOCAL_ENTRIES) seen.clear()
    const recent = (seen.get(identifier) ?? []).filter(time => now - time < WINDOW_MS)
    const success = recent.length < RATE_LIMIT
    if (success) recent.push(now)
    seen.set(identifier, recent)
    return {
      success,
      limit: RATE_LIMIT,
      remaining: RATE_LIMIT - recent.length,
      reset: recent[0] + WINDOW_MS,
    }
  }

  return async function check(identifier: string): Promise<RateLimitResult> {
    if (shared) {
      try {
        const { success, limit, remaining, reset } = await withDeadline(shared.limit(identifier), deadlineMs)
        return { success, limit, remaining, reset }
      } catch (error) {
        console.warn('[chat] rate limiter unavailable, counting in memory', error)
      }
    }
    return checkLocally(identifier, Date.now())
  }
}

export const checkChatRateLimit = createRateLimiter(upstash)
