import { type Lang, regionOf } from '@/i18n/languages';

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(regionOf(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatPeriod(
  start: string,
  end: string | null | undefined,
  lang: Lang,
  words: { since: string; monthsTo: string },
) {
  const year = (iso: string) => new Date(iso).getUTCFullYear();
  const month = (iso: string, length: 'long' | 'short') =>
    new Intl.DateTimeFormat(regionOf(lang), { month: length, timeZone: 'UTC' }).format(new Date(iso));
  if (!end) {
    return {
      years: capitalise(`${words.since} ${year(start)}`),
      months: capitalise(`${words.since} ${month(start, 'long')}`),
    };
  }
  return {
    years: year(start) === year(end) ? `${year(start)}` : `${year(start)} – ${year(end)}`,
    months: capitalise(`${month(start, 'short')} ${words.monthsTo} ${month(end, 'short')}`),
  };
}
