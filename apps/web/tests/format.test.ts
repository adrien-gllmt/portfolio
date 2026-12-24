import { expect, test } from 'vitest';
import { formatDate, formatPeriod } from '../src/lib/format';

test('writes a date in the language of the page, the same wherever the site is built', () => {
  expect(formatDate('2026-03-05', 'fr')).toBe('5 mars 2026');
  expect(formatDate('2026-03-05', 'en')).toBe('5 Mar 2026');
  expect(formatDate('2026-03-05T23:59:59Z', 'en')).toBe('5 Mar 2026');
});

test('writes how long a job lasted, or since when for the current one', () => {
  const fr = { since: 'depuis', monthsTo: 'à' };
  const en = { since: 'since', monthsTo: 'to' };
  expect(formatPeriod('2025-02-01', null, 'fr', fr)).toEqual({ years: 'Depuis 2025', months: 'Depuis février' });
  expect(formatPeriod('2025-02-01', null, 'en', en)).toEqual({ years: 'Since 2025', months: 'Since February' });
  expect(formatPeriod('2022-10-01', '2024-08-01', 'fr', fr)).toEqual({ years: '2022 – 2024', months: 'Oct. à août' });
  expect(formatPeriod('2022-10-01', '2024-08-01', 'en', en)).toEqual({ years: '2022 – 2024', months: 'Oct to Aug' });
  expect(formatPeriod('2024-01-01', '2024-06-01', 'fr', fr).years).toBe('2024');
});
