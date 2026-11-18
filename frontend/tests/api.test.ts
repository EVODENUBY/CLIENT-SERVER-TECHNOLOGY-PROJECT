import { describe, expect, it } from 'vitest';
import { ApiRequestError, errorMessage, toListResult } from '../src/lib/api';

describe('api helpers', () => {
  it('falls back to default pagination metadata', () => {
    const result = toListResult({ success: true, data: [{ id: '1' }] });
    expect(result.meta).toEqual({ page: 1, limit: 1, total: 1, totalPages: 1 });
  });

  it('returns API error messages', () => {
    const error = new ApiRequestError(400, 'Invalid request', 'BAD_REQUEST');
    expect(errorMessage(error)).toBe('Invalid request');
  });

  it('handles unknown errors', () => {
    expect(errorMessage('boom')).toBe('Something went wrong. Please try again.');
  });
});
