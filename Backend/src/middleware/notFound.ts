import type { Request, Response } from 'express';
import { fail } from '../utils/apiResponse';

export function notFound(req: Request, res: Response): void {
  res.status(404).json(fail(`No route for ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}
