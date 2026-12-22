import { expect, test } from 'vitest';
import { formatDate } from '../src/lib/format';

test('writes a date in the language of the page, the same wherever the site is built', () => {
  expect(formatDate('2026-03-05', 'fr')).toBe('5 mars 2026');
  expect(formatDate('2026-03-05', 'en')).toBe('5 Mar 2026');
  expect(formatDate('2026-03-05T23:59:59Z', 'en')).toBe('5 Mar 2026');
});
