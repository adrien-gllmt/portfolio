import type { APIRoute } from 'astro';
import { getHome, getPages } from '@/cms/pages';
import { getPosts } from '@/cms/posts';
import { getProjects } from '@/cms/projects';
import { seoOf } from '@/cms/seo';
import { pathIn } from '@/cms/site';
import { defaultLang, languages } from '@/i18n/languages';
import { escapeMarkup } from '@/lib/escape';

interface Entry {
  path: string;
  noindex: boolean;
  updatedAt?: string;
}

export const GET: APIRoute = async ({ site }) => {
  const [home, pages, projects, posts] = await Promise.all([
    getHome(defaultLang),
    getPages(defaultLang),
    getProjects(defaultLang),
    getPosts(defaultLang),
  ]);
  const entries: Entry[] = [
    { path: '', noindex: seoOf(home.meta).noindex },
    { path: 'projects/', noindex: seoOf(pages.projects.meta).noindex },
    ...projects.map((p) => ({ path: `projects/${p.slug}/`, noindex: p.seo.noindex, updatedAt: p.updatedAt })),
    { path: 'blog/', noindex: seoOf(pages.blog.meta).noindex },
    ...posts.map((p) => ({ path: `blog/${p.slug}/`, noindex: p.seo.noindex, updatedAt: p.updatedAt })),
  ];

  const url = (lang: (typeof languages)[number]['code'], path: string) =>
    escapeMarkup(new URL(pathIn(lang, path), site).href);
  const urls = entries
    .filter((e) => !e.noindex)
    .flatMap((e) =>
      languages.map(({ code }) =>
        [
          '  <url>',
          `    <loc>${url(code, e.path)}</loc>`,
          ...(e.updatedAt ? [`    <lastmod>${e.updatedAt}</lastmod>`] : []),
          ...languages.map(
            (l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${url(l.code, e.path)}"/>`,
          ),
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${url(defaultLang, e.path)}"/>`,
          '  </url>',
        ].join('\n'),
      ),
    );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
