import { describe, expect, it } from 'vitest';
import { escapeRegex, normalizeText } from '../src/utils/normalize';

describe('normalizeText', () => {
  it('trims, collapses whitespace and lowercases', () => {
    expect(normalizeText('  North   Zone  ')).toBe('north zone');
  });

  it('produces the same key for case and whitespace variants', () => {
    expect(normalizeText('Central Zone')).toBe(normalizeText('  CENTRAL   zone '));
  });
});

describe('escapeRegex', () => {
  it('escapes regex metacharacters', () => {
    expect(escapeRegex('Zone (North)')).toBe('Zone \\(North\\)');
  });
});
