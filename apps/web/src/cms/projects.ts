import type { Project as CmsProject, Technology } from '@portfolio/cms/types';
import type { Lang } from '@/i18n/languages';
import { safeUrl } from '@/lib/url';
import { all, expanded, type Img, image, ownText } from './client';
import { type Seo, seoOf } from './seo';
import { getUi } from './ui';

export interface Tech {
  slug: string;
  name: string;
  kind: Technology['kind'];
}

export interface Project {
  slug: string;
  title: string;
  summary: string;
  year?: number;
  ongoing: boolean;
  cover?: Img;
  stack: Tech[];
  url?: string;
  source?: string;
  story: CmsProject['story'];
  seo: Seo;
  updatedAt: string;
}

const tech = (t: Technology): Tech => ({ slug: t.slug, name: t.name, kind: t.kind });

export async function getProjects(lang: Lang): Promise<Project[]> {
  const [docs, own] = await Promise.all([
    all<CmsProject>('projects', lang, { sort: '_order' }),
    all<CmsProject>('projects', lang, { ...ownText, 'select[meta]': 'true' }),
  ]);
  const meta = new Map(own.map((p) => [p.id, p.meta]));
  return docs.map((p) => ({
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    year: p.year ?? undefined,
    ongoing: Boolean(p.ongoing),
    cover: image(p.cover),
    stack: expanded(p.technologies).map(tech),
    url: safeUrl(p.url),
    source: safeUrl(p.source),
    story: p.story,
    seo: seoOf(meta.get(p.id)),
    updatedAt: p.updatedAt,
  }));
}

export async function getProjectFilters(lang: Lang) {
  const [projects, techs, s] = await Promise.all([
    getProjects(lang),
    all<Technology>('technologies', lang, { sort: '_order', depth: 0 }),
    getUi(lang),
  ]);
  const used = new Set(projects.flatMap((p) => p.stack.map((t) => t.slug)));
  const chips = (kind: Tech['kind']) =>
    techs.filter((t) => t.kind === kind && used.has(t.slug)).map((t) => ({ id: t.slug, label: t.name }));
  return [
    { id: 'langs', label: s.languages, chips: chips('language') },
    { id: 'fws', label: s.frameworks, chips: chips('framework') },
  ].filter((g) => g.chips.length > 0);
}
