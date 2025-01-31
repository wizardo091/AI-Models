import morgan from 'morgan';
import { Request } from 'express';
import { stream } from '../config/logger';

// Create request logger middleware using Morgan
export const requestLogger = morgan(
  // Log format
  ':method :url :status :res[content-length] - :response-time ms',
  // Options
  {
    // Use our Winston logger stream
    stream,
    // Skip logging for successful health check endpoints to reduce noise
    skip: (req: Request) => req.url === '/health' && req.method === 'GET'
  }
); 