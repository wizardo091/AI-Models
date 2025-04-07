import rateLimit from 'express-rate-limit';
import logger from '../config/logger';
import { ApiError } from '../types/error';
import { Request } from 'express';

export const rateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 120, // Limit each IP to 120 requests per minute
  message: 'Too many requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  // Get IP from X-Forwarded-For when behind proxy
  keyGenerator: (req: Request): string => {
    const xForwardedFor = req.headers['x-forwarded-for'];
    if (process.env.NODE_ENV === 'production' && xForwardedFor) {
      // Get the first IP in the X-Forwarded-For chain (original client IP)
      const clientIp = Array.isArray(xForwardedFor) 
        ? xForwardedFor[0] 
        : xForwardedFor.split(',')[0].trim();
      return clientIp || req.socket.remoteAddress || '0.0.0.0';
    }
    return req.socket.remoteAddress || '0.0.0.0';
  },
  skip: (req) => {
    // Skip rate limiting for local development
    if (process.env.NODE_ENV !== 'production') {
      return true;
    }
    // Skip rate limiting for trusted proxies
    const ip = req.socket.remoteAddress || '';
    return ip === '127.0.0.1' || ip === '::1' || ip.startsWith('::ffff:127.0.0.1');
  },
  handler: (req, res, next, options) => {
    logger.warn('Rate limit exceeded:', {
      ip: req.socket.remoteAddress,
      path: req.path,
      headers: req.headers
    });
    next(new ApiError(429, options.message));
  },
}); 