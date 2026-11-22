import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema, truckSchema, zoneSchema } from '../src/schemas';

describe('form schemas', () => {
  it('rejects an invalid login email', () => {
    const result = loginSchema.safeParse({ email: 'not-an-email', password: 'secret123' });
    expect(result.success).toBe(false);
  });

  it('accepts valid login credentials', () => {
    const result = loginSchema.safeParse({ email: 'resident@gmail.com', password: 'secret123' });
    expect(result.success).toBe(true);
  });

  it('rejects mismatched registration passwords', () => {
    const result = registerSchema.safeParse({
      fullName: 'evode muyisingizemwese',
      email: 'evode.m@gmail.com',
      password: 'secret123',
      confirmPassword: 'different123'
    });
    expect(result.success).toBe(false);
  });

  it('trims zone names', () => {
    const result = zoneSchema.parse({ name: '  North Zone  ', description: '', addressLabel: '' });
    expect(result.name).toBe('North Zone');
  });

  it('coerces truck capacity to a number', () => {
    const result = truckSchema.parse({
      fleetCode: 'TRK-01',
      registrationNumber: 'ABC-123',
      status: 'AVAILABLE',
      capacity: '1200'
    });
    expect(result.capacity).toBe(1200);
  });
});
