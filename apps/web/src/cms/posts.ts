import type { Post as CmsPost, Topic } from '@portfolio/cms/types';
import { type Lang, languages } from '@/i18n/languages';
import { all, expanded, type Img, image } from './client';
import { type Seo, seoOf } from './seo';
import { getUi } from './ui';

export interface Post {
  slug: string;
  date: string;
  read: number;
  title: string;
  text: string;
  topics: { slug: string; name: string }[];
  language: Lang;
  lang?: Lang;
  cover?: Img;
  content: CmsPost['content'];
  seo: Seo;
  updatedAt: string;
}

export async function getPosts(lang: Lang): Promise<Post[]> {
  const docs = await all<CmsPost>('posts', lang, { sort: '-publishedAt' });
  return docs.map((p) => ({
    slug: p.slug,
    date: p.publishedAt.slice(0, 10),
    read: p.readingTime ?? 1,
    title: p.title,
    text: p.excerpt,
    topics: expanded(p.topics).map((t: Topic) => ({ slug: t.slug, name: t.name })),
    language: p.language,
    lang: p.language === lang ? undefined : p.language,
    cover: image(p.cover),
    content: p.content,
    seo: seoOf(p.meta),
    updatedAt: p.updatedAt,
  }));
}

export async function getPostFilters(lang: Lang) {
  const [posts, topics, s] = await Promise.all([
    getPosts(lang),
    all<Topic>('topics', lang, { sort: '_order', depth: 0 }),
    getUi(lang),
  ]);
  const usedTopics = new Set(posts.flatMap((p) => p.topics.map((t) => t.slug)));
  const usedLangs = new Set(posts.map((p) => p.language));
  return [
    {
      id: 'topics',
      label: s.topics,
      chips: topics.filter((t) => usedTopics.has(t.slug)).map((t) => ({ id: t.slug, label: t.name })),
    },
    {
      id: 'written',
      label: s.writtenIn,
      any: s.anyLanguage,
      chips: languages
        .filter((l) => usedLangs.has(l.code))
        .map((l) => ({ id: l.code, label: l.name, lang: l.code === lang ? undefined : l.code })),
    },
  ].filter((g) => g.chips.length > 0);
}
