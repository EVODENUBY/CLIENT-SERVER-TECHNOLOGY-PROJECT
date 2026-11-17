import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { verifyToken } from '../modules/auth/auth.service';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { findActiveUser } from '../modules/auth/auth.service';

export const requireAuth = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const token = req.cookies?.[env.COOKIE_NAME] as string | undefined;

  if (!token) {
    next(ApiError.unauthorized('Please sign in', 'AUTHENTICATION_REQUIRED'));
    return;
  }

  const payload = verifyToken(token);
  const user = await findActiveUser(payload.sub);

  if (!user) {
    next(ApiError.unauthorized('Session is no longer valid', 'INVALID_SESSION'));
    return;
  }

  req.auth = { userId: user.id, role: user.role };
  next();
});

export const requireAdmin = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  if (!req.auth) {
    next(ApiError.unauthorized('Please sign in', 'AUTHENTICATION_REQUIRED'));
    return;
  }

  if (req.auth.role !== 'ADMIN') {
    next(ApiError.forbidden('Administrator access required', 'ADMIN_ONLY'));
    return;
  }

  next();
});

export const requireResident = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  if (!req.auth) {
    next(ApiError.unauthorized('Please sign in', 'AUTHENTICATION_REQUIRED'));
    return;
  }

  if (req.auth.role !== 'RESIDENT') {
    next(ApiError.forbidden('Resident access required', 'RESIDENT_ONLY'));
    return;
  }

  next();
});
