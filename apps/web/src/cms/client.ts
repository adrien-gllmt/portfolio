import { CMS_PUBLIC_URL } from 'astro:env/client';
import { CMS_URL, PREVIEW, PREVIEW_SECRET } from 'astro:env/server';
import type { Media } from '@portfolio/cms/types';
import { pictureWidths } from '@portfolio/shared/pictures';
import type { ImageOutputFormat } from 'astro';
import { type Lang, languages } from '@/i18n/languages';

const cache = new Map<string, { at: number; value: Promise<unknown> }>();
const shortLifetime = 2000;
const short = import.meta.env.DEV || PREVIEW;

export function get<T>(path: string, params: Record<string, string | number | boolean> = {}): Promise<T> {
  const url = new URL(`/api/${path}`, CMS_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  if (PREVIEW) url.searchParams.set('draft', 'true');
  const key = url.href;
  const cached = cache.get(key);
  if (!cached || (short && Date.now() - cached.at > shortLifetime)) {
    cache.set(key, {
      at: Date.now(),
      value: fetch(url, {
        headers: PREVIEW && PREVIEW_SECRET ? { 'X-Preview-Secret': PREVIEW_SECRET } : undefined,
        signal: AbortSignal.timeout(30_000),
      })
        .catch((e) => {
          const why = e.name === 'TimeoutError' ? 'no answer within 30 s' : (e.cause?.code ?? e.message);
          throw new Error(
            `The CMS doesn't answer at ${CMS_URL} (${why}). Start it with \`npm run dev:cms\`, or set CMS_URL.`,
          );
        })
        .then(async (res) => {
          if (!res.ok) throw new Error(`The CMS answered ${res.status} for ${url.pathname}${url.search}`);
          return res.json();
        }),
    });
  }
  return cache.get(key)!.value as Promise<T>;
}

export const all = <T>(collection: string, lang: Lang, params: Record<string, string | number> = {}) =>
  get<{ docs: T[] }>(collection, { locale: lang, depth: 1, pagination: false, ...params }).then((r) => r.docs);

export const global = <T>(slug: string, lang: Lang, depth = 1, params: Record<string, string | number> = {}) =>
  get<T>(`globals/${slug}`, { locale: lang, depth, ...params });

export const ownText = { 'fallback-locale': 'none' } as const;

// The CMS writes its files' addresses with its public address (SERVER_URL); the build reaches it at
// CMS_URL, visitors at CMS_PUBLIC_URL
const on = (url: string, base: string) => {
  const u = new URL(url, base);
  return new URL(u.pathname + u.search, base).href;
};

export interface ImgFile {
  src: string;
  width: number;
  height: number;
  format: ImageOutputFormat;
}

export interface Img {
  widths: ImgFile[];
  original?: ImgFile;
  share?: ImgFile;
  small?: ImgFile;
  name: string;
  width: number;
  height: number;
  alt: string;
  altLang?: Lang;
}

const formats: Record<string, ImageOutputFormat> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
};

type FileData = { url?: string | null; width?: number | null; height?: number | null; mimeType?: string | null };

export function image(m: Media | number | null | undefined): Img | undefined {
  if (!m || typeof m === 'number' || !m.width || !m.height) return undefined;
  // Payload rewrites a picture's files under the same names (focal point, sizes made again)
  const version = `?v=${Date.parse(m.updatedAt).toString(36)}`;
  const file = (f: FileData | null | undefined): ImgFile | undefined => {
    const format = f?.mimeType ? formats[f.mimeType] : undefined;
    if (!f?.url || !f.width || !f.height || !format) return undefined;
    return { src: on(f.url, CMS_URL) + version, width: f.width, height: f.height, format };
  };
  const sizes = [...pictureWidths.map((w) => m.sizes?.[`w${w}` as const]), m.sizes?.full];
  const byWidth = new Map<number, ImgFile>();
  for (const f of sizes.map(file)) if (f && !byWidth.has(f.width)) byWidth.set(f.width, f);
  const widths = [...byWidth.values()].sort((a, b) => a.width - b.width);
  const original = file(m);
  if (widths.length === 0 && !original) return undefined;
  const alt = m.decorative ? '' : (m.alt ?? '');
  const altLang = languages.find((l) => l.code === m.altLanguage)?.code;
  return {
    widths,
    original,
    share: file(m.sizes?.share),
    small: file(m.sizes?.w160),
    name: m.filename ?? '',
    width: m.width,
    height: m.height,
    alt,
    altLang: alt ? altLang : undefined,
  };
}

export function fileUrl(m: Media | number | null | undefined): string | undefined {
  if (!m || typeof m === 'number' || !m.url) return undefined;
  return on(m.url, CMS_PUBLIC_URL);
}

export const expanded = <T extends object>(items: (number | T)[] | null | undefined): T[] =>
  (items ?? []).filter((x): x is T => typeof x === 'object' && x !== null);
