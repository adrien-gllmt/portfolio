import type { APIRoute } from 'astro';
import { getSite, publicFile } from '@/cms/site';
import { defaultLang } from '@/i18n/languages';
import { pageColours } from '@/lib/theme';

export const GET: APIRoute = async () => {
  const site = await getSite(defaultLang);
  const name = site.titleSuffix;
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const manifest = {
    name,
    short_name: name.length <= 12 ? name : initials,
    description: site.description,
    lang: defaultLang,
    start_url: publicFile(''),
    scope: publicFile(''),
    display: 'browser',
    background_color: pageColours.night,
    theme_color: pageColours.night,
    icons: [
      { src: publicFile('icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: publicFile('icon-512.png'), sizes: '512x512', type: 'image/png' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), { headers: { 'Content-Type': 'application/manifest+json' } });
};
