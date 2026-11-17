import { describe, expect, it } from 'vitest';
import { paginationMeta } from '../src/utils/pagination';

describe('paginationMeta', () => {
  it('calculates total pages from total and limit', () => {
    expect(paginationMeta({ page: 2, limit: 10 }, 25)).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3
    });
  });

  it('returns zero pages for an empty result', () => {
    expect(paginationMeta({ page: 1, limit: 20 }, 0).totalPages).toBe(0);
  });
});
