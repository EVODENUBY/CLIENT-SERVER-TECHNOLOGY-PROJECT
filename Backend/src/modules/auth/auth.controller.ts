import type { Request, Response } from 'express';
import { env } from '../../config/env';
import { ok, created } from '../../utils/apiResponse';
import {
  COOKIE_MAX_AGE_MS,
  findActiveUser,
  login,
  registerResident,
  signInWithGoogle
} from './auth.service';

function setSessionCookie(res: Response, token: string): void {
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: COOKIE_MAX_AGE_MS,
    path: '/'
  });
}

export async function register(req: Request, res: Response): Promise<void> {
  const user = await registerResident(req.body);
  res.status(201).json(created({ user: user.toJSON() }, 'Resident registered'));
}

export async function googleSignIn(req: Request, res: Response): Promise<void> {
  const { user, token } = await signInWithGoogle(req.body.credential);
  setSessionCookie(res, token);
  res.json(ok({ user: user.toJSON() }, 'Signed in with Google'));
}

export async function signIn(req: Request, res: Response): Promise<void> {
  const { user, token } = await login(req.body);
  setSessionCookie(res, token);
  res.json(ok({ user: user.toJSON() }, 'Signed in'));
}

export async function signOut(_req: Request, res: Response): Promise<void> {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/'
  });
  res.json(ok({ signedOut: true }, 'Signed out'));
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await findActiveUser(req.auth!.userId);
  res.json(ok({ user: user?.toJSON() ?? null }));
}
