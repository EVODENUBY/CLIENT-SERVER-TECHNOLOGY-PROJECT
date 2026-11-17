import { describe, expect, it } from 'vitest';
import type { UserDocument } from '../src/models';
import { signToken, verifyToken } from '../src/modules/auth/auth.service';

const admin = {
  id: '507f1f77bcf86cd799439011',
  role: 'ADMIN'
} as unknown as UserDocument;

describe('session tokens', () => {
  it('round trips a valid token', () => {
    const token = signToken(admin);
    const payload = verifyToken(token);

    expect(payload.sub).toBe(admin.id);
    expect(payload.role).toBe('ADMIN');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('rejects malformed tokens', () => {
    expect(() => verifyToken('not.a.token')).toThrow();
  });
});
