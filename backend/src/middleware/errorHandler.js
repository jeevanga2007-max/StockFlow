import { env } from '../config/env.js';

/**
 * Centralized Express error-handling middleware.
 * Maps PostgreSQL error codes (unique, FK, check, not-null) to clean HTTP responses.
 */
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || null;

  // PostgreSQL constraint error codes
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Duplicate record violates unique constraint';
    details = err.detail || null;
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Invalid reference: related record does not exist or is in use';
    details = err.detail || null;
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Value violates database check constraint';
    details = err.detail || null;
  } else if (err.code === '23502') {
    statusCode = 400;
    message = 'Missing required field';
    details = err.column || null;
  }

  if (statusCode >= 500) {
    console.error('[Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}
