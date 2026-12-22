import type { Experience as CmsExperience, Technology } from '@portfolio/cms/types';
import { type Lang, regionOf } from '@/i18n/languages';
import { all, expanded, type Img, image } from './client';
import { getUi } from './ui';

export interface Experience {
  current: boolean;
  when: string;
  months: string;
  title: string;
  where: string;
  logo?: Img;
  text: string;
  items: { text: string; tags: string[] }[];
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export async function getExperience(lang: Lang): Promise<Experience[]> {
  const [docs, s] = await Promise.all([all<CmsExperience>('experience', lang, { sort: '-start' }), getUi(lang)]);
  return docs.map((e) => {
    const start = new Date(e.start);
    const end = e.end ? new Date(e.end) : undefined;
    const month = (d: Date) => new Intl.DateTimeFormat(regionOf(lang), { month: 'short', timeZone: 'UTC' }).format(d);
    const years = end
      ? start.getUTCFullYear() === end.getUTCFullYear()
        ? `${start.getUTCFullYear()}`
        : `${start.getUTCFullYear()} – ${end.getUTCFullYear()}`
      : `${start.getUTCFullYear()} – ${s.now}`;
    return {
      current: !end,
      when: years,
      months: capitalise(`${month(start)} ${s.monthsTo} ${end ? month(end) : s.now}`),
      title: e.title,
      where: e.place ?? '',
      logo: image(e.logo),
      text: e.text ?? '',
      items: (e.items ?? []).map((it) => ({
        text: it.text,
        tags: expanded(it.technologies).map((t: Technology) => t.name),
      })),
    };
  });
}
