import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Only initialize if env vars are present (graceful degradation in dev)
let authRatelimit: Ratelimit | null = null;

if (process.env.UPSTASH_REDIS_URL && process.env.UPSTASH_REDIS_TOKEN) {
  authRatelimit = new Ratelimit({
    redis: new Redis({
      url: process.env.UPSTASH_REDIS_URL,
      token: process.env.UPSTASH_REDIS_TOKEN,
    }),
    limiter: Ratelimit.slidingWindow(10, "1 m"), // 10 requests per minute
    analytics: true,
  });
}

export async function checkAuthRateLimit(identifier: string): Promise<{ success: boolean; remaining: number }> {
  if (!authRatelimit) return { success: true, remaining: 999 };
  const result = await authRatelimit.limit(identifier);
  return { success: result.success, remaining: result.remaining };
}
