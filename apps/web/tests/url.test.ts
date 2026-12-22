import { expect, test } from 'vitest';
import { safeUrl } from '../src/lib/url';

test.each([
  ['https://example.com/a?b#c', 'https://example.com/a?b#c'],
  [' /projects/tower/ ', '/projects/tower/'],
  ['#contact', '#contact'],
  ['mailto:ada@example.com', 'mailto:ada@example.com'],
  ['tel:+33102030405', 'tel:+33102030405'],
])('keeps %j', (url, kept) => {
  expect(safeUrl(url)).toBe(kept);
});

test.each([
  'javascript:alert(1)',
  'JavaScript:alert(1)',
  'java\nscript:alert(1)',
  '\u0001javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'vbscript:x',
  '',
  ' ',
  null,
  undefined,
  42,
])('drops %j', (url) => {
  expect(safeUrl(url)).toBeUndefined();
});
