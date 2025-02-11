export class ApiError extends Error {
  statusCode: number;
  
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }
}

export class ValidationError extends ApiError {
  errors: any[];
  
  constructor(message: string, errors: any[] = []) {
    super(400, message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string) {
    super(401, message);
    this.name = 'AuthenticationError';
  }
}

export class DatabaseError extends ApiError {
  constructor(message: string) {
    super(500, message);
    this.name = 'DatabaseError';
  }
} 