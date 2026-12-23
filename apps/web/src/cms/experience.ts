import type { Experience as CmsExperience, Technology } from '@portfolio/cms/types';
import type { Lang } from '@/i18n/languages';
import { formatPeriod } from '@/lib/format';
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

export async function getExperience(lang: Lang): Promise<Experience[]> {
  const [docs, s] = await Promise.all([all<CmsExperience>('experience', lang, { sort: '-start' }), getUi(lang)]);
  return docs.map((e) => {
    const { years, months } = formatPeriod(e.start, e.end, lang, s);
    return {
      current: !e.end,
      when: years,
      months,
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
