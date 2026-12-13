import { prisma } from './prisma';

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
}

const defaultConfig: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute
};

const endpointConfigs: Record<string, RateLimitConfig> = {
  '/api/auth/2fa/verify': { windowMs: 600000, maxRequests: 8 },
  '/scores': { windowMs: 60000, maxRequests: 20 },
  '/api/auth/login': { windowMs: 15 * 60 * 1000, maxRequests: 5 }, // 5 per 15 min
  '/api/auth/register': { windowMs: 60 * 60 * 1000, maxRequests: 3 }, // 3 per hour
  '/api/auth/forgot-password': { windowMs: 60 * 60 * 1000, maxRequests: 3 }, // 3 per hour
  '/api/auth/reset-password': { windowMs: 60 * 60 * 1000, maxRequests: 5 }, // 5 per hour
  '/api/reviews': { windowMs: 60 * 1000, maxRequests: 10 }, // 10 per minute
};

export async function checkRateLimit(
  identifier: string,
  endpoint: string,
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const config = endpointConfigs[endpoint] || defaultConfig;
  const now = new Date();
  const windowStart = new Date(now.getTime() - config.windowMs);

  // A fixed window with an atomic increment, isolated by endpoint.
  const [row] = await prisma.$queryRaw<
    Array<{ count: number; windowStart: Date }>
  >`INSERT INTO "RateLimit"
    ("id","identifier","endpoint","count","windowStart") VALUES
    (${crypto.randomUUID()},${identifier},${endpoint},1,${now})
    ON CONFLICT ("identifier","endpoint") DO UPDATE SET
    "count"=CASE WHEN "RateLimit"."windowStart" <= ${windowStart} THEN 1 ELSE "RateLimit"."count"+1 END,
    "windowStart"=CASE WHEN "RateLimit"."windowStart" <= ${windowStart} THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count","windowStart"`;
  return {
    allowed: row.count <= config.maxRequests,
    remaining: Math.max(0, config.maxRequests - row.count),
    resetAt: new Date(row.windowStart.getTime() + config.windowMs),
  };
}

export function getClientIP(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }
  return '127.0.0.1';
}
