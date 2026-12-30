import { Ratelimit } from '@upstash/ratelimit'
import { redis, withDeadline } from '@/lib/ai/redis'

type Rule = { limit: number; windowMs: number }

const PER_MINUTE: Rule = { limit: 5, windowMs: 60_000 }
// The free quota of the first model is about 500 answers a day for all visitors
// together. Without this rule, one script could use it up in under two hours.
const PER_DAY: Rule = { limit: 60, windowMs: 24 * 60 * 60_000 }

const REDIS_DEADLINE_MS = 1_000
const MAX_LOCAL_ENTRIES = 5_000

export type RateLimitResult = {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

type SharedLimiter = { limit(identifier: string): Promise<RateLimitResult> }

function sharedLimiter({ limit, windowMs }: Rule, prefix: string): SharedLimiter | null {
  return redis && new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(limit, `${windowMs} ms`), prefix })
}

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
export function createRateLimiter(
  shared: SharedLimiter | null,
  { limit: maxRequests, windowMs }: Rule = PER_MINUTE,
  deadlineMs = REDIS_DEADLINE_MS,
) {
  const seen = new Map<string, number[]>()

  function checkLocally(identifier: string, now: number): RateLimitResult {
    if (seen.size > MAX_LOCAL_ENTRIES) seen.clear()
    const recent = (seen.get(identifier) ?? []).filter(time => now - time < windowMs)
    const success = recent.length < maxRequests
    if (success) recent.push(now)
    seen.set(identifier, recent)
    return {
      success,
      limit: maxRequests,
      remaining: maxRequests - recent.length,
      reset: recent[0] + windowMs,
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

const checkMinute = createRateLimiter(sharedLimiter(PER_MINUTE, 'portfolio-site:chat'), PER_MINUTE)
const checkDay = createRateLimiter(sharedLimiter(PER_DAY, 'portfolio-site:chat-day'), PER_DAY)

/** Both rules are checked at the same time, so a silent Redis costs one deadline and not two. */
export async function checkChatRateLimit(identifier: string): Promise<RateLimitResult> {
  const [minute, day] = await Promise.all([checkMinute(identifier), checkDay(identifier)])
  return day.success ? minute : day
}

/** A sentence for the visitor, such as "Please wait about 3 hours and try again." */
export function describeWait(seconds: number): string {
  const [amount, unit] = seconds < 120
    ? [seconds, 'second']
    : seconds < 7200 ? [Math.ceil(seconds / 60), 'minute'] : [Math.ceil(seconds / 3600), 'hour']
  return `Too many questions. Please wait about ${amount} ${unit}${amount === 1 ? '' : 's'} and try again.`
}
