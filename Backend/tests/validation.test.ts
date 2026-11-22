import { describe, expect, it } from 'vitest';
import { registerSchema } from '../src/validators/auth';
import { createZoneSchema, updateZoneSchema } from '../src/validators/zone';
import { createTruckSchema } from '../src/validators/truck';

describe('validation schemas', () => {
  it('rejects blank zone names', () => {
    const result = createZoneSchema.safeParse({ body: { name: '   ' } });
    expect(result.success).toBe(false);
  });

  it('accepts a valid zone', () => {
    const result = createZoneSchema.safeParse({ body: { name: 'Central Zone' } });
    expect(result.success).toBe(true);
  });

  it('rejects empty zone updates', () => {
    const result = updateZoneSchema.safeParse({
      params: { id: '507f1f77bcf86cd799439011' },
      body: {}
    });
    expect(result.success).toBe(false);
  });

  it('rejects a truck with an invalid identifier', () => {
    const result = createTruckSchema.safeParse({
      body: { fleetCode: 'T-1', registrationNumber: 'R-1', capacity: -5 }
    });
    expect(result.success).toBe(false);
  });

  it('blocks role escalation during public registration', () => {
    const result = registerSchema.safeParse({
      body: {
        fullName: 'Evode muyisingize ',
        email: 'evode.m@gmail.com',
        password: 'StrongPass123',
        role: 'ADMIN'
      }
    });
    expect(result.success).toBe(false);
  });
});
