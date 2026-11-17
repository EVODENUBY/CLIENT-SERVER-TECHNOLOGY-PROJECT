import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { scoped } from '../logger';
import { ApiError } from '../utils/ApiError';
import { fail } from '../utils/apiResponse';

const logger = scoped('error');

interface MongoDuplicateError {
  code?: number;
  keyValue?: Record<string, unknown>;
}

function isDuplicateKeyError(error: unknown): error is MongoDuplicateError {
  return typeof error === 'object' && error !== null && (error as MongoDuplicateError).code === 11000;
}

export function errorHandler(error: unknown, req: Request, res: Response, next: NextFunction): void {
  void next;

  if (res.headersSent) {
    return;
  }

  if (error instanceof ApiError) {
    logger.warn(`${req.method} ${req.originalUrl} -> ${error.status} ${error.code}`);
    res.status(error.status).json(fail(error.message, error.code, error.details));
    return;
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
    logger.warn(`${req.method} ${req.originalUrl} -> 400 VALIDATION_ERROR`);
    res.status(400).json(fail('Request validation failed', 'VALIDATION_ERROR', details));
    return;
  }

  if (isDuplicateKeyError(error)) {
    logger.warn(`${req.method} ${req.originalUrl} -> 409 DUPLICATE_KEY`, { keyValue: error.keyValue });
    res.status(409).json(fail('A record with these values already exists', 'RESOURCE_CONFLICT'));
    return;
  }

  logger.error(`${req.method} ${req.originalUrl} -> 500`, { error: String(error) });
  res.status(500).json(
    fail(
      'Unexpected server error',
      'INTERNAL_ERROR',
      env.NODE_ENV === 'production' ? undefined : String(error)
    )
  );
}
