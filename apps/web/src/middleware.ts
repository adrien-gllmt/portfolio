import { defineMiddleware } from 'astro:middleware';
import { CMS_PUBLIC_URL } from 'astro:env/client';
import { PREVIEW, PREVIEW_SECRET } from 'astro:env/server';
import { SESSION_S, sessionToken, verify } from '@portfolio/shared/preview-token';

const COOKIE = 'preview';

const refuse = () =>
  new Response('This preview opens from the CMS: its Live Preview pane, on a project, post or page.', {
    status: 401,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!PREVIEW || ctx.isPrerendered) return next();
  const secret = PREVIEW_SECRET;
  if (!secret || secret.length < 32) return refuse();

  const link = ctx.url.searchParams.get('preview');
  if (link !== null) {
    if (!verify(secret, 'link', link)) return refuse();
    ctx.cookies.set(COOKIE, sessionToken(secret), {
      httpOnly: true,
      sameSite: 'lax',
      // Behind the server's nginx the request arrives as plain HTTP; browsers accept secure cookies on localhost
      secure: import.meta.env.PROD || ctx.url.protocol === 'https:',
      path: import.meta.env.BASE_URL.replace(/\/$/, '') || '/',
      maxAge: SESSION_S,
    });
    const clean = new URL(ctx.url);
    clean.searchParams.delete('preview');
    return ctx.redirect(clean.pathname + clean.search, 303);
  }
  if (!verify(secret, 'session', ctx.cookies.get(COOKIE)?.value)) return refuse();

  const res = await next();
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  res.headers.set('Content-Security-Policy', `frame-ancestors 'self' ${new URL(CMS_PUBLIC_URL).origin}`);
  return res;
});
