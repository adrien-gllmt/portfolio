import type { Ui } from '@portfolio/cms/types';
import type { Lang } from '@/i18n/languages';
import { global } from './client';

export async function getUi(lang: Lang) {
  const { navigation, lists, writeUps, viewer, forms, experience } = await global<Ui>('ui', lang, 0);
  return {
    ...navigation,
    ...lists,
    ...writeUps,
    ...viewer,
    ...forms,
    ...experience,
  };
}
