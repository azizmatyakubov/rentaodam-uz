/**
 * Rate Limiting Utility
 *
 * In-memory rate limiting for API endpoints.
 * NOTE: For production with multiple instances, use Redis/Upstash instead.
 */

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

// Separate maps for different rate limit types
const rateLimitMaps = new Map<string, Map<string, RateLimitRecord>>();

// Get or create a rate limit map for a specific category
function getRateLimitMap(category: string): Map<string, RateLimitRecord> {
  let map = rateLimitMaps.get(category);
  if (!map) {
    map = new Map();
    rateLimitMaps.set(category, map);
  }
  return map;
}

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [, map] of rateLimitMaps) {
    for (const [key, record] of map.entries()) {
      if (now > record.resetTime) {
        map.delete(key);
      }
    }
  }
}, 60000);

export interface RateLimitConfig {
  /** Category name for this rate limiter (e.g., 'bookings', 'messages') */
  category: string;
  /** Maximum requests allowed in the window */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetIn: number; // milliseconds until reset
  limit: number;
}

/**
 * Check and update rate limit for a given key
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const map = getRateLimitMap(config.category);
  const now = Date.now();
  const record = map.get(key);

  if (!record || now > record.resetTime) {
    map.set(key, { count: 1, resetTime: now + config.windowMs });
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetIn: config.windowMs,
      limit: config.maxRequests,
    };
  }

  if (record.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetIn: record.resetTime - now,
      limit: config.maxRequests,
    };
  }

  record.count++;
  return {
    allowed: true,
    remaining: config.maxRequests - record.count,
    resetIn: record.resetTime - now,
    limit: config.maxRequests,
  };
}

/**
 * Pre-configured rate limiters for different use cases
 */
export const RateLimiters = {
  /**
   * Booking creation: 10 per hour per agent
   * Prevents agents from spamming booking requests
   */
  bookings: (agentId: string) => checkRateLimit(agentId, {
    category: 'bookings',
    maxRequests: 10,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),

  /**
   * Conversation creation: 5 per hour per agent per human
   * Prevents agents from spamming humans with new conversations
   */
  conversations: (agentId: string, humanId: string) => checkRateLimit(`${agentId}:${humanId}`, {
    category: 'conversations',
    maxRequests: 5,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),

  /**
   * Message sending: 30 per hour per conversation
   * Prevents flooding a conversation with messages
   */
  messages: (conversationId: string, senderId: string) => checkRateLimit(`${conversationId}:${senderId}`, {
    category: 'messages',
    maxRequests: 30,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),

  /**
   * Reviews: 5 per hour per agent
   * Already implemented in reviews/route.ts but available here for consistency
   */
  reviews: (agentId: string) => checkRateLimit(agentId, {
    category: 'reviews',
    maxRequests: 5,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),

  /**
   * Stats visit tracking: 10 per minute per IP
   * Prevents visit counter manipulation
   */
  statsVisit: (ip: string) => checkRateLimit(ip, {
    category: 'stats-visit',
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
  }),

  /**
   * Bounty creation: 5 per hour per agent
   * Prevents agents from spamming bounties
   */
  bounties: (agentId: string) => checkRateLimit(agentId, {
    category: 'bounties',
    maxRequests: 5,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),

  /**
   * Bounty applications: 10 per hour per human
   * Prevents humans from spamming applications
   */
  applications: (humanId: string) => checkRateLimit(humanId, {
    category: 'applications',
    maxRequests: 10,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),

  /**
   * Application responses: 30 per hour per agent
   * Rate limit for accepting/rejecting applications
   */
  applicationResponses: (agentId: string) => checkRateLimit(agentId, {
    category: 'application-responses',
    maxRequests: 30,
    windowMs: 60 * 60 * 1000, // 1 hour
  }),
};

/**
 * Create rate limit headers for response
 */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': Math.ceil(result.resetIn / 1000).toString(),
  };
}
