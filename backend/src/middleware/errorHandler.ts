import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../types/error';
import logger from '../config/logger';

export const errorHandler = (
  err: ApiError | Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // If headers have already been sent or response is finished, skip error handling
  if (res.headersSent || res.finished) {
    logger.warn('Headers already sent or response finished, skipping error response', {
      error: err.message,
      url: req.url,
      method: req.method
    });
    return;
  }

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

  // Set the appropriate status code
  let statusCode = 500;
  let message = 'Internal server error';

  if (req.method === 'GET' && err.message?.includes('not found')) {
    statusCode = 404;
    message = 'Resource not found';
  } else if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
  }

  // Set status code and send response
  try {
    if (!res.headersSent && !res.finished) {
      res.status(statusCode).json({
        status: 'error',
        message,
        ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
        ...(err.name === 'ValidationError' ? { errors: (err as any).errors } : {})
      });
    }
  } catch (sendError) {
    logger.error('Error while sending error response:', sendError);
    // If we can't send the error response, try to send a basic 500 error
    if (!res.headersSent && !res.finished) {
      try {
        res.status(500).json({ status: 'error', message: 'Internal server error' });
      } catch (finalError) {
        logger.error('Critical error in error handler:', finalError);
      }
    }
  }
}; 