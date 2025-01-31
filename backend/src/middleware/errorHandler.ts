import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../types/error';
import logger from '../config/logger';

export const errorHandler = (
  err: ApiError | Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log error details
  logger.error('Error occurred:', {
    error: {
      message: err.message,
      stack: err.stack,
      name: err.name,
      statusCode: (err as ApiError).statusCode || 500
    },
    request: {
      method: req.method,
      url: req.url,
      body: req.body,
      params: req.params,
      query: req.query,
      headers: {
        ...req.headers,
        authorization: req.headers.authorization ? '[REDACTED]' : undefined
      }
    }
  });

  // For 404 errors that aren't wrapped in ApiError
  if (req.method === 'GET' && !res.headersSent && err.message?.includes('not found')) {
    return res.status(404).json({
      status: 'error',
      message: 'Resource not found',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }

  // Handle validation errors (from express-validator)
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: (err as any).errors,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }

  // Handle unknown errors
  return res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
}; 