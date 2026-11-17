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

export async function findActiveUser(userId: string): Promise<UserDocument | null> {
  return User.findOne({ _id: userId, accountStatus: 'ACTIVE' });
}

export async function registerResident(input: RegisterInput): Promise<AuthResult> {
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

  return { user, token: signToken(user) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ normalizedEmail: normalizeText(input.email) });

  if (!user || user.accountStatus !== 'ACTIVE' || !(await comparePassword(input.password, user.passwordHash))) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  return { user, token: signToken(user) };
}
