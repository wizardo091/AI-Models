import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { ApiError } from '../../types/error';

export const validate = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Only take the first error message to maintain backward compatibility
    const firstError = errors.array()[0];
    throw new ApiError(400, firstError.msg);
  }
  next();
}; 