import type { NextFunction, Request, Response } from 'express';
import { scoped } from './index';

const logger = scoped('http');

export function httpLogger(req: Request, res: Response, next: NextFunction): void {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.request(req.method, req.originalUrl, res.statusCode, durationMs, {
      ip: req.ip,
      requestId: req.requestId
    });
  });

  next();
}
