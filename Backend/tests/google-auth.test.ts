import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/env', () => ({
  env: {
    GOOGLE_CLIENT_ID: 'client-123',
    JWT_SECRET: 'test-secret',
    JWT_EXPIRES_IN: '7d'
  }
}));

import { verifyGoogleIdToken } from '../src/modules/auth/auth.service';

function tokenPayload(overrides: Record<string, unknown> = {}) {
  return {
    sub: 'google-user-1',
    email: 'resident@gmail.com',
    email_verified: true,
    name: 'evode muyisingize',
    aud: 'client-123',
    iss: 'https://accounts.google.com',
    exp: Math.floor(Date.now() / 1000) + 300,
    ...overrides
  };
}

function stubTokenResponse(payload: Record<string, unknown>, ok = true) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => payload }));
}

describe('Google ID token verification', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts a valid Google credential', async () => {
    stubTokenResponse(tokenPayload());

    await expect(verifyGoogleIdToken('credential')).resolves.toEqual({
      sub: 'google-user-1',
      email: 'resident@gmail.com',
      fullName: 'Evode muyisingize'
    });
  });

  it('rejects credentials issued for another client', async () => {
    stubTokenResponse(tokenPayload({ aud: 'other-client' }));

    await expect(verifyGoogleIdToken('credential')).rejects.toMatchObject({
      code: 'INVALID_GOOGLE_CREDENTIAL'
    });
  });

  it('rejects credentials with unverified or expired identities', async () => {
    stubTokenResponse(tokenPayload({ email_verified: false }));

    await expect(verifyGoogleIdToken('credential')).rejects.toMatchObject({
      code: 'INVALID_GOOGLE_CREDENTIAL'
    });
  });
});
