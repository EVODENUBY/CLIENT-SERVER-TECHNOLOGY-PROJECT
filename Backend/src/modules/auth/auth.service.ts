import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import type { UserRole } from '../../constants/enums';
import { Resident, User, type UserDocument } from '../../models';
import { ApiError } from '../../utils/ApiError';
import { normalizeText } from '../../utils/normalize';

const SALT_ROUNDS = 12;

export const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface TokenPayload {
  sub: string;
  role: UserRole;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  zoneId?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: UserDocument;
  token: string;
}

function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(user: UserDocument): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  } as jwt.SignOptions);
}

export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
  } catch {
    throw ApiError.unauthorized('Session is missing or invalid', 'INVALID_TOKEN');
  }
}

interface GoogleProfile {
  sub: string;
  email: string;
  fullName: string;
}

const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

export async function verifyGoogleIdToken(credential: string): Promise<GoogleProfile> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw ApiError.serviceUnavailable('Google sign-in is not configured', 'GOOGLE_SIGN_IN_NOT_CONFIGURED');
  }

  let response: globalThis.Response;
  try {
    response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  } catch {
    throw ApiError.serviceUnavailable('Google verification is unavailable', 'GOOGLE_VERIFICATION_UNAVAILABLE');
  }

  if (!response.ok) {
    throw ApiError.unauthorized('Google credential is invalid or expired', 'INVALID_GOOGLE_CREDENTIAL');
  }

  const payload = (await response.json()) as Record<string, unknown>;
  const sub = String(payload.sub ?? '');
  const email = String(payload.email ?? '').trim();
  const audience = String(payload.aud ?? '');
  const issuer = String(payload.iss ?? '');
  const expiresAt = Number(payload.exp);
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';

  if (
    !sub ||
    !email ||
    audience !== env.GOOGLE_CLIENT_ID ||
    !GOOGLE_ISSUERS.has(issuer) ||
    !emailVerified ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Math.floor(Date.now() / 1000)
  ) {
    throw ApiError.unauthorized('Google credential is invalid or expired', 'INVALID_GOOGLE_CREDENTIAL');
  }

  const rawName = String(payload.name ?? email.split('@')[0]).trim().slice(0, 100) || 'PWCS Resident';
  const fullName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

  return { sub, email, fullName };
}

export async function findActiveUser(userId: string): Promise<UserDocument | null> {
  return User.findOne({ _id: userId, accountStatus: 'ACTIVE' });
}

export async function registerResident(input: RegisterInput): Promise<UserDocument> {
  const normalizedEmail = normalizeText(input.email);

  if (await User.exists({ normalizedEmail })) {
    throw ApiError.conflict('Email is already registered', 'EMAIL_IN_USE');
  }

  const user = await User.create({
    authSubject: randomUUID(),
    fullName: input.fullName,
    email: input.email.trim(),
    normalizedEmail,
    passwordHash: await hashPassword(input.password),
    role: 'RESIDENT'
  });

  await Resident.create({
    userId: user._id,
    requestedZoneId: input.zoneId ?? null,
    verificationStatus: 'PENDING'
  });

  return user;
}

export async function signInWithGoogle(credential: string): Promise<AuthResult> {
  const profile = await verifyGoogleIdToken(credential);
  const normalizedEmail = normalizeText(profile.email);
  const googleSubject = `google:${profile.sub}`;

  let user = await User.findOne({ authSubject: googleSubject });

  if (!user) {
    user = await User.findOne({ normalizedEmail });

    if (user) {
      user.authSubject = googleSubject;
      await user.save();
    } else {
      user = await User.create({
        authSubject: googleSubject,
        fullName: profile.fullName,
        email: profile.email,
        normalizedEmail,
        passwordHash: `google:${profile.sub}`,
        role: 'RESIDENT',
        accountStatus: 'ACTIVE'
      });

      await Resident.create({
        userId: user._id,
        requestedZoneId: null,
        verificationStatus: 'PENDING'
      });
    }
  }

  if (user.accountStatus !== 'ACTIVE') {
    throw ApiError.forbidden('This account is suspended', 'ACCOUNT_SUSPENDED');
  }

  return { user, token: signToken(user) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ normalizedEmail: normalizeText(input.email) });

  if (!user || user.accountStatus !== 'ACTIVE' || !(await comparePassword(input.password, user.passwordHash))) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  return { user, token: signToken(user) };
}
