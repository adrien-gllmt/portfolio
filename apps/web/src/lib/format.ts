import { type Lang, regionOf } from '@/i18n/languages';

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(regionOf(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}
