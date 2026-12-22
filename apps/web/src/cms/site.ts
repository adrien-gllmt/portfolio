import { getRelativeLocaleUrl } from 'astro:i18n';
import type { Site } from '@portfolio/cms/types';
import { type Lang, languages } from '@/i18n/languages';
import { safeUrl } from '@/lib/url';
import { fileUrl, global, image } from './client';
import { getUi } from './ui';

export type PageKey = 'home' | 'projects' | 'blog';

export async function getSite(lang: Lang) {
  const site = await global<Site>('site', lang);
  // A new CMS: Site has required fields, so unsaved it has no author, and there is nothing to build yet
  if (!site.author)
    throw new Error(
      'The CMS has no content yet: its Site settings were never saved. Fill it first (in development: `npm run seed -w @portfolio/cms`; on a server: deploy/README.md, "The first deploy").',
    );
  return {
    author: site.author,
    titleSuffix: site.titleSuffix || site.author,
    title: site.title,
    description: site.description,
    cv: fileUrl(site.cv),
    shareImage: image(site.shareImage),
    socials: (site.socials ?? []).flatMap((s) => {
      const url = safeUrl(s.url);
      return url ? [{ platform: s.platform, url }] : [];
    }),
  };
}

export const pathIn = (lang: Lang, path = '') => getRelativeLocaleUrl(lang, path);

export const feedPath = (lang: Lang) => pathIn(lang, 'rss.xml').replace(/\/$/, '');

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const publicFile = (file: string) => `${base}/${file}`;

const pathOf = (url: URL) => {
  const path = base && url.pathname.startsWith(`${base}/`) ? url.pathname.slice(base.length) : url.pathname;
  const parts = path.split('/').filter(Boolean);
  if (languages.some((l) => l.code === parts[0])) parts.shift();
  return parts.join('/');
};

export const samePageIn = (lang: Lang, url: URL) => {
  const path = pathOf(url);
  return pathIn(lang, path ? `${path}/` : '');
};

export async function getNav(lang: Lang): Promise<{ key: PageKey; label: string; href: string; alts: Alt[] }[]> {
  const s = await getUi(lang);
  const other = await otherLanguages(lang);
  const item = (key: PageKey, label: 'navHome' | 'navProjects' | 'navBlog', path?: string) => ({
    key,
    label: s[label],
    href: pathIn(lang, path),
    alts: other.map(([code, t]) => ({ lang: code, text: t[label] })),
  });
  return [item('home', 'navHome'), item('projects', 'navProjects', 'projects/'), item('blog', 'navBlog', 'blog/')];
}

type Alt = { lang: Lang; text: string };

export const otherLanguages = (lang: Lang) =>
  Promise.all(languages.filter((l) => l.code !== lang).map(async (l) => [l.code, await getUi(l.code)] as const));
