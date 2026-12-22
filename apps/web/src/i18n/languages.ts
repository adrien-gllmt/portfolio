import { defaultLanguage, type LanguageCode, languages } from '@portfolio/shared/languages';

export { languages };
export type Lang = LanguageCode;
export const defaultLang: Lang = defaultLanguage;

export const langOf = (astro: { currentLocale?: string }): Lang =>
  (languages.some((l) => l.code === astro.currentLocale) ? astro.currentLocale : defaultLang) as Lang;

export const regionOf = (lang: Lang) => languages.find((l) => l.code === lang)!.region;

export const languageName = (code: Lang, inLang: Lang) =>
  new Intl.DisplayNames([inLang], { type: 'language' }).of(code) ?? code;

export const localeParam = (lang: Lang) => (lang === defaultLang ? undefined : lang);

export const everyLanguage = () => languages.map((l) => ({ params: { locale: localeParam(l.code) } }));
