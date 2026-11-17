import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { scoped } from '../logger';
import { ApiError } from '../utils/ApiError';
import { fail } from '../utils/apiResponse';
import { isDuplicateKeyError } from '../utils/mongoErrors';

const logger = scoped('error');

interface MongoDuplicateError {
  keyValue?: Record<string, unknown>;
}

function respond(req: Request, res: Response, status: number, message: string, code: string, details?: unknown): void {
  logger.warn(`${req.method} ${req.originalUrl} -> ${status} ${code}`, { requestId: req.requestId });
  res.status(status).json({ ...fail(message, code, details), requestId: req.requestId });
}

export function errorHandler(error: unknown, req: Request, res: Response, next: NextFunction): void {
  void next;

  if (res.headersSent) {
    return;
  }

  if (error instanceof ApiError) {
    respond(req, res, error.status, error.message, error.code, error.details);
    return;
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
    respond(req, res, 400, 'Request validation failed', 'VALIDATION_ERROR', details);
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    respond(req, res, 400, `Invalid value for ${error.path}`, 'INVALID_IDENTIFIER');
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((item) => ({ path: item.path, message: item.message }));
    respond(req, res, 400, 'Document validation failed', 'VALIDATION_ERROR', details);
    return;
  }

  if (isDuplicateKeyError(error)) {
    const keyValue = (error as MongoDuplicateError).keyValue;
    logger.warn(`${req.method} ${req.originalUrl} -> 409 DUPLICATE_KEY`, { requestId: req.requestId, keyValue });
    res.status(409).json({
      ...fail('A record with these values already exists', 'RESOURCE_CONFLICT'),
      requestId: req.requestId
    });
    return;
  }

  logger.error(`${req.method} ${req.originalUrl} -> 500`, {
    requestId: req.requestId,
    error: String(error)
  });
  res.status(500).json({
    ...fail(
      'Unexpected server error',
      'INTERNAL_ERROR',
      env.NODE_ENV === 'production' ? undefined : String(error)
    ),
    requestId: req.requestId
  });
}
