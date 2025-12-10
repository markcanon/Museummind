import { Request, Response, NextFunction } from "express";

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
  message?: string;
  statusCode?: number;
  name?: string;
}

interface TokenBucket {
  tokens: number;
  lastRefill: number;
}

const allBucketStores: Map<string, TokenBucket>[] = [];

const DEFAULT_CONFIG: RateLimitConfig = {
  windowMs: 60 * 1000,
  maxRequests: 100,
  message: "Too many requests, please try again later",
  statusCode: 429,
};

function getDefaultKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' 
    ? forwarded.split(',')[0].trim() 
    : req.ip || req.socket.remoteAddress || 'unknown';
  
  const token = req.query.token as string;
  if (token) {
    return `token:${token}`;
  }
  
  return `ip:${ip}`;
}

export function rateLimiter(config: Partial<RateLimitConfig> = {}) {
  const { windowMs, maxRequests, keyGenerator, message, statusCode } = {
    ...DEFAULT_CONFIG,
    ...config,
  };

  const buckets = new Map<string, TokenBucket>();
  allBucketStores.push(buckets);

  return (req: Request, res: Response, next: NextFunction) => {
    const key = (keyGenerator || getDefaultKey)(req);
    const now = Date.now();

    let bucket = buckets.get(key);

    if (!bucket) {
      bucket = {
        tokens: maxRequests,
        lastRefill: now,
      };
      buckets.set(key, bucket);
    }

    const timePassed = now - bucket.lastRefill;
    const refillAmount = Math.floor(timePassed / windowMs) * maxRequests;

    if (refillAmount > 0) {
      bucket.tokens = Math.min(maxRequests, bucket.tokens + refillAmount);
      bucket.lastRefill = now;
    }

    if (bucket.tokens > 0) {
      bucket.tokens--;
      
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', bucket.tokens);
      res.setHeader('X-RateLimit-Reset', Math.ceil((bucket.lastRefill + windowMs) / 1000));
      
      next();
    } else {
      const retryAfter = Math.ceil((windowMs - (now - bucket.lastRefill)) / 1000);
      
      res.setHeader('Retry-After', retryAfter);
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', 0);
      res.setHeader('X-RateLimit-Reset', Math.ceil((bucket.lastRefill + windowMs) / 1000));
      
      res.status(statusCode!).json({
        error: message,
        retryAfter,
      });
    }
  };
}

setInterval(() => {
  const now = Date.now();
  const staleThreshold = 5 * 60 * 1000;
  
  for (const buckets of allBucketStores) {
    const entries = Array.from(buckets.entries());
    for (const [key, bucket] of entries) {
      if (now - bucket.lastRefill > staleThreshold) {
        buckets.delete(key);
      }
    }
  }
}, 60 * 1000);

export const publicApiLimiter = rateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  message: "Rate limit exceeded. Please wait before making more requests.",
});

export const askQuestionLimiter = rateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: "Too many questions submitted. Please wait before asking more.",
});

export const streamingLimiter = rateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 5,
  message: "Streaming session limit reached. Please wait before starting a new session.",
});
