import rateLimit from 'express-rate-limit';
import logger from '../config/logger';

export const rateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 120, // Limit each IP to 120 requests per minute
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn('Rate limit exceeded:', {
      ip: req.ip,
      path: req.path,
      headers: req.headers
    });
    res.status(429).json(options.message);
  },
}); 