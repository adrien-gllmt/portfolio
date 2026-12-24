import type { Home, Page, Technology } from '@portfolio/cms/types';
import type { Lang } from '@/i18n/languages';
import { expanded, global, ownText } from './client';

export async function getHome(lang: Lang) {
  const [home, own] = await Promise.all([
    global<Home>('home', lang),
    global<Pick<Home, 'meta' | 'about'>>('home', lang, 1, {
      ...ownText,
      'select[meta]': 'true',
      'select[about][short]': 'true',
    }),
  ]);
  return {
    ...home,
    about: { ...home.about, short: own.about?.short },
    meta: own.meta,
    skills: (home.skills?.branches ?? []).map((b) => ({
      name: b.name,
      shape: b.shape,
      items: expanded(b.technologies).map((t: Technology) => t.name),
    })),
  };
}

export async function getPages(lang: Lang) {
  const [pages, own] = await Promise.all([
    global<Page>('pages', lang),
    global<Pick<Page, 'projects' | 'blog'>>('pages', lang, 1, {
      ...ownText,
      'select[projects][meta]': 'true',
      'select[blog][meta]': 'true',
    }),
  ]);
  return {
    ...pages,
    projects: { ...pages.projects, meta: own.projects?.meta },
    blog: { ...pages.blog, meta: own.blog?.meta },
  };
}
