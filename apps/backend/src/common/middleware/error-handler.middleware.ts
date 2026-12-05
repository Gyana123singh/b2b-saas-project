import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/app-error';
import { sendError } from '../utils/response';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // 1. Handled Application Errors
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.code, err.details);
    return;
  }

  // 2. Zod Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    sendError(res, 'Validation failed for request data', 422, 'VALIDATION_ERROR', formattedErrors);
    return;
  }

  // 3. Mongoose Duplicate Key Error (E11000)
  if (err.name === 'MongoServerError' && err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    sendError(
      res,
      `A record with that ${fields.join(', ')} already exists.`,
      409,
      'DUPLICATE_KEY_ERROR',
      err.keyValue
    );
    return;
  }

  // 4. Mongoose Validation / Cast Errors
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    sendError(res, err.message || 'Invalid database payload', 400, 'VALIDATION_ERROR');
    return;
  }

  // 5. MongoDB Connectivity / Buffering Errors
  if (
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    (err.name === 'MongooseError' && /buffering timed out|not connected/i.test(err.message || ''))
  ) {
    sendError(
      res,
      'Database is currently offline; unable to complete request.',
      503,
      'DB_OFFLINE'
    );
    return;
  }

  // 6. Fallback Internal Server Error
  console.error('[Unhandled Error]', err);
  sendError(
    res,
    process.env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred.'
      : err.message || 'Internal Server Error',
    500,
    'INTERNAL_SERVER_ERROR'
  );
}
