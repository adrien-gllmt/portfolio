import { defaultLanguage } from './languages';

const sections = { projects: 'projects/', posts: 'blog/' } as const;

export type PageCollection = keyof typeof sections;

export const pageCollections = Object.keys(sections) as PageCollection[];

// nginx's return needs its code written out: each one has a line in apps/web/nginx.conf
export const redirectCodes = ['301', '302', '307', '308'] as const;

export type RedirectCode = (typeof redirectCodes)[number];

export const localePath = (lang: string, path = ''): string => `/${lang === defaultLanguage ? '' : `${lang}/`}${path}`;

export const documentPath = (collection: PageCollection, slug: string, lang: string): string =>
  localePath(lang, `${sections[collection]}${slug}/`);
