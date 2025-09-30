import { Request, Response, NextFunction } from 'express';
import { logger, securityLogger } from '../utils/logger';
import { env } from '../config/environment';
import { ApiResponse, ApiError } from '../types';

/**
 * Custom error class for API errors
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;
  public details?: any;

  constructor(message: string, statusCode = 500, code?: string, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Async error wrapper for route handlers
 */
export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Not found middleware
 */
export function notFoundHandler(req: Request, res: Response, next: NextFunction): void {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND');

  logger.warn('Route not found', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  next(error);
}

/**
 * Global error handler middleware
 */
export function globalErrorHandler(
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let err = { ...error } as AppError;
  err.message = error.message;

  // Log error details
  logger.error('Global error handler triggered', {
    error: err.message,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.body,
    params: req.params,
    query: req.query
  });

  // Database errors
  if (error.message.includes('duplicate key')) {
    err = handleDuplicateKeyError(error);
  }

  if (error.message.includes('validation failed') || error.message.includes('violates')) {
    err = handleValidationError(error);
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    err = new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }

  if (error.name === 'TokenExpiredError') {
    err = new AppError('Token expired', 401, 'TOKEN_EXPIRED');
  }

  // Rate limiting errors
  if (error.message.includes('Too many requests')) {
    securityLogger.warn('Rate limit error', {
      ip: req.ip,
      url: req.originalUrl,
      error: error.message
    });
  }

  // Security-related errors
  if (err.statusCode === 401 || err.statusCode === 403) {
    securityLogger.warn('Security error', {
      error: err.message,
      code: err.code,
      ip: req.ip,
      url: req.originalUrl,
      userAgent: req.get('User-Agent')
    });
  }

  sendErrorResponse(err, res);
}

/**
 * Handle database duplicate key errors
 */
function handleDuplicateKeyError(error: Error): AppError {
  const message = 'Duplicate field value entered';
  return new AppError(message, 400, 'DUPLICATE_FIELD');
}

/**
 * Handle database validation errors
 */
function handleValidationError(error: Error): AppError {
  const message = 'Invalid input data';
  return new AppError(message, 400, 'VALIDATION_ERROR');
}

/**
 * Send error response to client
 */
function sendErrorResponse(err: AppError, res: Response): void {
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational || false;

  // Prepare error response
  const errorResponse: ApiResponse = {
    success: false,
    error: err.message || 'Internal server error'
  };

  // Include additional details in development
  if (env.NODE_ENV === 'development') {
    errorResponse.details = {
      code: err.code,
      stack: err.stack,
      details: err.details
    };
  } else {
    // In production, only include code for operational errors
    if (isOperational && err.code) {
      errorResponse.details = { code: err.code };
    }

    // Don't leak error details in production for non-operational errors
    if (!isOperational) {
      errorResponse.error = 'Something went wrong';
    }
  }

  res.status(statusCode).json(errorResponse);
}

/**
 * Handle uncaught exceptions
 */
export function handleUncaughtException(): void {
  process.on('uncaughtException', (err: Error) => {
    logger.error('Uncaught Exception! Shutting down...', {
      error: err.message,
      stack: err.stack
    });

    process.exit(1);
  });
}

/**
 * Handle unhandled promise rejections
 */
export function handleUnhandledRejection(): void {
  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    logger.error('Unhandled Rejection! Shutting down...', {
      reason: reason.message || reason,
      stack: reason.stack
    });

    // Close server gracefully
    process.exit(1);
  });
}

/**
 * Validation error helper
 */
export function createValidationError(message: string, field?: string): AppError {
  return new AppError(message, 400, 'VALIDATION_ERROR', { field });
}

/**
 * Not found error helper
 */
export function createNotFoundError(resource: string, id?: string): AppError {
  const message = id ? `${resource} with id ${id} not found` : `${resource} not found`;
  return new AppError(message, 404, 'NOT_FOUND', { resource, id });
}

/**
 * Unauthorized error helper
 */
export function createUnauthorizedError(message = 'Unauthorized'): AppError {
  return new AppError(message, 401, 'UNAUTHORIZED');
}

/**
 * Forbidden error helper
 */
export function createForbiddenError(message = 'Forbidden'): AppError {
  return new AppError(message, 403, 'FORBIDDEN');
}

/**
 * Conflict error helper
 */
export function createConflictError(message: string, details?: any): AppError {
  return new AppError(message, 409, 'CONFLICT', details);
}

/**
 * Rate limit error helper
 */
export function createRateLimitError(message = 'Rate limit exceeded'): AppError {
  return new AppError(message, 429, 'RATE_LIMIT_EXCEEDED');
}

/**
 * Service unavailable error helper
 */
export function createServiceUnavailableError(message = 'Service temporarily unavailable'): AppError {
  return new AppError(message, 503, 'SERVICE_UNAVAILABLE');
}