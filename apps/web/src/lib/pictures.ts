import { getImage } from 'astro:assets';
import { CMS_PUBLIC_URL } from 'astro:env/client';
import { PREVIEW } from 'astro:env/server';
import type { Img, ImgFile } from '@/cms/client';
import { media } from '@/lib/media';
import layout from '@/styles/tokens/layout.css?raw';

export async function fileSrc(f: ImgFile): Promise<string> {
  if (PREVIEW) {
    const at = new URL(f.src);
    return new URL(at.pathname + at.search, CMS_PUBLIC_URL).href;
  }
  return (await getImage({ src: f.src, width: f.width, height: f.height, format: f.format })).src;
}

export const originalSrc = (img: Img) => fileSrc(img.original ?? img.widths.at(-1)!);

export async function sources(img: Img): Promise<{ src: string; srcset?: string }> {
  if (img.widths.length === 0) return { src: await fileSrc(img.original!) };
  const srcs = await Promise.all(img.widths.map(fileSrc));
  return { src: srcs.at(-1)!, srcset: img.widths.map((f, i) => `${srcs[i]} ${f.width}w`).join(', ') };
}

function read(pattern: RegExp): number[] {
  const found = pattern.exec(layout);
  if (!found) throw new Error(`styles/tokens/layout.css no longer matches ${pattern}`);
  return found.slice(1).map(Number);
}
const [col] = read(/--col:\s*([\d.]+)rem;/);
const [tabletCol] = read(/@media \(--tablet\)\s*\{[^}]*--col:\s*([\d.]+)rem;/);
const [gap] = read(/--space-6:\s*([\d.]+)rem;/);
const [base, slopeCqi] = read(/--gutter:\s*clamp\([\d.]+rem,\s*([\d.]+)rem\s*\+\s*([\d.]+)cqi/);
const slope = slopeCqi / 100;

const round = (n: number) => Math.round(n * 100) / 100;
const fluid = (share: number, gaps = 0) =>
  `calc(${round((1 - 2 * slope) * share * 100)}vw - ${round((2 * base + gaps * gap) * share)}rem)`;
const reaches = (width: number) => `(width >= ${Math.ceil(((width + 2 * base) / (1 - 2 * slope)) * 100) / 100}rem)`;

export const shows = {
  column: [
    `${reaches(col)} ${col}rem`,
    `${media('desktop-up')} ${fluid(1)}`,
    `${reaches(tabletCol)} ${tabletCol}rem`,
    fluid(1),
  ].join(', '),
  card: [
    `${reaches(col)} ${round((col - gap) / 2)}rem`,
    `${media('desktop-up')} ${fluid(1 / 2, 1)}`,
    `${reaches(tabletCol)} ${round((tabletCol - gap) / 2)}rem`,
    `${media('tablet-up')} ${fluid(1 / 2, 1)}`,
    fluid(1),
  ].join(', '),
  largeCard: [
    `${reaches(col)} ${round(col * 0.6)}rem`,
    `${media('desktop-up')} ${fluid(0.6)}`,
    `${reaches(tabletCol)} ${tabletCol}rem`,
    fluid(1),
  ].join(', '),
  logo: '20px',
};
