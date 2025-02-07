import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

interface ValidationOptions {
  query?: string[];
  params?: string[];
  body?: string[];
}

export const validateRequest = (options: ValidationOptions) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Validate query parameters
      if (options.query) {
        const missingQuery = options.query.filter(param => !req.query[param]);
        if (missingQuery.length > 0) {
          logger.warn('Missing required query parameters:', {
            missing: missingQuery,
            path: req.path,
            ip: req.ip
          });
          return res.status(400).json({
            error: `Missing required query parameters: ${missingQuery.join(', ')}`
          });
        }
      }

      // Validate URL parameters
      if (options.params) {
        const missingParams = options.params.filter(param => !req.params[param]);
        if (missingParams.length > 0) {
          logger.warn('Missing required URL parameters:', {
            missing: missingParams,
            path: req.path,
            ip: req.ip
          });
          return res.status(400).json({
            error: `Missing required URL parameters: ${missingParams.join(', ')}`
          });
        }
      }

      // Validate body parameters
      if (options.body) {
        const missingBody = options.body.filter(param => !req.body || !req.body[param]);
        if (missingBody.length > 0) {
          logger.warn('Missing required body parameters:', {
            missing: missingBody,
            path: req.path,
            ip: req.ip
          });
          return res.status(400).json({
            error: `Missing required body parameters: ${missingBody.join(', ')}`
          });
        }
      }

      next();
    } catch (error: any) {
      logger.error('Error in request validation:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        path: req.path,
        ip: req.ip
      });
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}; 