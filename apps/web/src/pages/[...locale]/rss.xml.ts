import type { APIRoute } from 'astro';
import { getPages } from '@/cms/pages';
import { getPosts } from '@/cms/posts';
import { feedPath, getSite, pathIn } from '@/cms/site';
import { escapeMarkup } from '@/lib/escape';
import { everyLanguage, langOf, regionOf } from '@/i18n/languages';

export const getStaticPaths = everyLanguage;


export const GET: APIRoute = async (context) => {
  const lang = langOf(context);
  const [site, pages, posts] = await Promise.all([getSite(lang), getPages(lang), getPosts(lang)]);
  const at = (path: string) => new URL(pathIn(lang, path), context.site).href;
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toUTCString();

  const items = posts.map((p) => {
    const link = at(`blog/${p.slug}/`);
    return `    <item>
      <title>${escapeMarkup(p.title)}</title>
      <link>${escapeMarkup(link)}</link>
      <guid isPermaLink="true">${escapeMarkup(link)}</guid>
      <pubDate>${day(p.date)}</pubDate>
      <description>${escapeMarkup(p.text)}</description>
      <dc:language>${regionOf(p.language)}</dc:language>
      <dc:creator>${escapeMarkup(site.author)}</dc:creator>
${p.topics.map((t) => `      <category>${escapeMarkup(t.name)}</category>`).join('\n')}
    </item>`;
  });

  const self = new URL(feedPath(lang), context.site).href;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeMarkup(`${pages.blog.title} | ${site.titleSuffix}`)}</title>
    <link>${escapeMarkup(at('blog/'))}</link>
    <description>${escapeMarkup(pages.blog.lead)}</description>
    <language>${regionOf(lang)}</language>
    <atom:link href="${escapeMarkup(self)}" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${new Date(Math.max(...posts.map((p) => Date.parse(p.updatedAt)))).toUTCString()}</lastBuildDate>\n` : ''}${items.join('\n')}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
