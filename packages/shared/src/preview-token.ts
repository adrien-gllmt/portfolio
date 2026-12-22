import { createHmac, timingSafeEqual } from 'node:crypto';

export type TokenKind = 'link' | 'session';

const LINK_WINDOW_S = 600;
export const SESSION_S = 8 * 60 * 60;

const sign = (secret: string, kind: TokenKind, exp: number) =>
  createHmac('sha256', secret).update(`${kind}:${exp}`).digest('base64url');

// The same for 10 minutes, so the Live Preview pane's address stays put
export function linkToken(secret: string, now = Date.now()): string {
  const exp = (Math.floor(now / 1000 / LINK_WINDOW_S) + 2) * LINK_WINDOW_S;
  return `${exp}.${sign(secret, 'link', exp)}`;
}

export function sessionToken(secret: string, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + SESSION_S;
  return `${exp}.${sign(secret, 'session', exp)}`;
}

export function verify(secret: string, kind: TokenKind, token: string | undefined, now = Date.now()): boolean {
  const [expText, sig] = (token ?? '').split('.');
  const exp = Number(expText);
  if (!sig || !Number.isInteger(exp) || exp * 1000 < now) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(secret, kind, exp));
  return a.length === b.length && timingSafeEqual(a, b);
}
