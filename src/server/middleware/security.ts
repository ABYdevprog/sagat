// src/server/middleware/security.ts
import { Request, Response, NextFunction } from 'express';
import { isProduction } from '../config/env';

/**
 * Sets standard production HTTP security headers (clickjacking, MIME sniffing, referrer, HSTS).
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (isProduction()) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
}

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix?: string;
  message?: string;
  forceEnableInTest?: boolean;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

/**
 * Lightweight, memory-safe IP rate limiter middleware.
 * Automatically bypassed in `NODE_ENV=test` unless `forceEnableInTest` is true,
 * preventing false positives in integration stress suites while enforcing strict limits in dev/prod.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs,
    max,
    keyPrefix = 'global',
    message = 'Too many requests from this IP, please try again later.',
    forceEnableInTest = false,
  } = options;

  const buckets = new Map<string, BucketEntry>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (process.env.NODE_ENV === 'test' && !forceEnableInTest) {
      next();
      return;
    }

    const now = Date.now();
    // Periodic opportunistic pruning when map grows
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) {
          buckets.delete(k);
        }
      }
    }

    const forwarded = req.headers['x-forwarded-for'];
    const rawIp =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    const key = `${keyPrefix}:${rawIp}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, max - existing.count);
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (existing.count > max) {
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'TooManyRequests',
        message,
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    next();
  };
}
