// With NOINDEX every page says noindex rather than a Disallow here: crawlers only read noindex on pages
// they may crawl, and a disallowed page can still be listed from links.

import { NOINDEX } from 'astro:env/server';
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(
    NOINDEX
      ? 'User-agent: *\nAllow: /\n'
      : `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', site).href}\n`,
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  );
