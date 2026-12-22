import { expect, test } from 'vitest';
import { linkToken, SESSION_S, sessionToken, verify } from '../src/preview-token';

const secret = 'one secret of thirty-two letters';
const now = Date.UTC(2026, 0, 1);
const minutes = (n: number) => n * 60_000;

test('a link works for 10 minutes at least, 20 at most', () => {
  expect(verify(secret, 'link', linkToken(secret, now), now + minutes(20))).toBe(true);
  expect(verify(secret, 'link', linkToken(secret, now), now + minutes(20) + 1)).toBe(false);
  const late = now + minutes(10) - 1;
  expect(verify(secret, 'link', linkToken(secret, late), late + minutes(10))).toBe(true);
});

test('a link stays the same for 10 minutes, so the preview pane does not reload', () => {
  expect(linkToken(secret, now + minutes(10) - 1)).toBe(linkToken(secret, now));
  expect(linkToken(secret, now + minutes(10))).not.toBe(linkToken(secret, now));
});

test('a session ends', () => {
  const token = sessionToken(secret, now);
  expect(verify(secret, 'session', token, now + SESSION_S * 1000)).toBe(true);
  expect(verify(secret, 'session', token, now + SESSION_S * 1000 + 1)).toBe(false);
});

test('a link is not a session, nor the other way round', () => {
  expect(verify(secret, 'session', linkToken(secret, now), now)).toBe(false);
  expect(verify(secret, 'link', sessionToken(secret, now), now)).toBe(false);
});

test('refuses a token signed with another secret, pushed back, cut short or made up', () => {
  const token = linkToken(secret, now);
  const [expires, signature] = token.split('.');
  const made = [
    linkToken('another secret of thirty letters', now),
    `${Number(expires) + 3600}.${signature}`,
    `${expires}.${signature.slice(1)}`,
    `${expires}.`,
    expires,
    'NaN.x',
    '',
    undefined,
  ];
  for (const wrong of made) expect(verify(secret, 'link', wrong, now)).toBe(false);
});
