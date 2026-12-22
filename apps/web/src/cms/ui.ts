import type { Ui } from '@portfolio/cms/types';
import { global } from './client';
import type { Lang } from '@/i18n/languages';

export async function getUi(lang: Lang) {
  const { navigation, lists, writeUps, forms, experience } = await global<Ui>('ui', lang, 0);
  return {
    ...navigation,
    ...lists,
    ...writeUps,
    ...forms,
    ...experience,
  };
}
