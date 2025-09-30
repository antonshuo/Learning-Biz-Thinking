import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import RedisStore from 'rate-limit-redis';
import { redisClient } from '../config/redis';
import { env } from '../config/environment';
import { securityLogger } from '../utils/logger';
import { AuthenticatedRequest } from './auth';

/**
 * Create a rate limiter with custom options
 */
export function createRateLimit(options: {
  windowMs: number;
  max: number;
  message?: string;
  skipPaths?: string[];
  keyGenerator?: (req: any) => string;
  prefix?: string;
}) {
  return rateLimit({
    // Use default memory store for now to avoid Redis store sharing issues
    // store: new RedisStore({ sendCommand: async (...args: any[]) => redisClient.call(args[0], ...args.slice(1)) as any, prefix: options.prefix || 'rl:' }),
    windowMs: options.windowMs,
    max: options.max,
    message: {
      success: false,
      error: options.message || 'Too many requests, please try again later',
      retryAfter: Math.ceil(options.windowMs / 1000)
    },
    keyGenerator: options.keyGenerator || ((req: AuthenticatedRequest) => {
      return req.user?.id || req.ip || 'unknown';
    }),
    skip: (req) => {
      // Skip health check endpoints
      if (req.path === '/health' || req.path === '/ready') {
        return true;
      }

      // Skip specified paths
      if (options.skipPaths && options.skipPaths.includes(req.path)) {
        return true;
      }

      return false;
    },
    handler: (req: any, res: any) => {
      securityLogger.warn('Rate limit exceeded', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.path,
        userId: (req as AuthenticatedRequest).user?.id
      });
      res.status(429).json({
        success: false,
        error: options.message || 'Too many requests, please try again later',
        retryAfter: Math.ceil(options.windowMs / 1000)
      });
    },
    standardHeaders: true,
    legacyHeaders: false
  });
}

/**
 * General API rate limiting
 */
export const generalRateLimit = createRateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS, // 15 minutes by default
  max: env.RATE_LIMIT_MAX_REQUESTS, // 100 requests by default
  message: 'Too many requests from this client, please try again later',
  prefix: 'rl:general:'
});

/**
 * Stricter rate limiting for authentication endpoints
 */
export const authRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: 'Too many authentication attempts, please try again later',
  prefix: 'rl:auth:',
  keyGenerator: (req: any) => {
    // Use IP for auth endpoints since user might not be authenticated yet
    return req.ip || 'unknown';
  }
});

/**
 * Rate limiting for AI research endpoints (more restrictive)
 */
export const researchRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 research requests per minute
  message: 'AI research rate limit exceeded. Please wait before making more requests.',
  prefix: 'rl:research:',
  keyGenerator: (req: AuthenticatedRequest) => {
    return req.user?.id || req.ip || 'unknown';
  }
});

/**
 * Rate limiting for company search
 */
export const searchRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 searches per minute
  message: 'Search rate limit exceeded. Please wait before searching again.',
  prefix: 'rl:search:'
});

/**
 * Rate limiting for card operations
 */
export const cardRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 card operations per minute
  message: 'Card operation rate limit exceeded. Please slow down.',
  prefix: 'rl:card:'
});

/**
 * Progressive delay middleware for repeated requests
 */
export const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // Allow 50 requests per windowMs without delay
  delayMs: () => 500, // Add 500ms delay per request after delayAfter
  maxDelayMs: 20000, // Maximum delay of 20 seconds
  skipFailedRequests: true,
  skipSuccessfulRequests: false,
});

/**
 * IP whitelist middleware for admin endpoints
 */
export function ipWhitelist(allowedIPs: string[]) {
  return (req: any, res: any, next: any) => {
    if (env.NODE_ENV === 'development') {
      return next();
    }

    const clientIP = req.ip || req.connection.remoteAddress || '';

    if (allowedIPs.includes(clientIP)) {
      return next();
    }

    securityLogger.warn('IP not whitelisted', {
      ip: clientIP,
      path: req.path,
      userAgent: req.get('User-Agent')
    });

    res.status(403).json({
      success: false,
      error: 'Access denied: IP not whitelisted'
    });
  };
}

/**
 * User-based rate limiting (for authenticated requests)
 */
export const userRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute per user
  message: 'User rate limit exceeded. Please slow down your requests.',
  prefix: 'rl:user:',
  keyGenerator: (req: AuthenticatedRequest) => {
    return req.user?.id || req.ip || 'unknown';
  }
});

/**
 * Admin endpoints rate limiting
 */
export const adminRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200, // Higher limit for admin users
  message: 'Admin rate limit exceeded.',
  prefix: 'rl:admin:'
});

// Export rate limiters based on endpoint types
export const rateLimiters = {
  general: generalRateLimit,
  auth: authRateLimit,
  research: researchRateLimit,
  search: searchRateLimit,
  card: cardRateLimit,
  user: userRateLimit,
  admin: adminRateLimit,
  speed: speedLimiter
};