export const languages = [
  { code: 'fr', name: 'Français', region: 'fr-FR' },
  { code: 'en', name: 'English', region: 'en-GB' },
] as const;

export type LanguageCode = (typeof languages)[number]['code'];
export const defaultLanguage: LanguageCode = languages[0].code;
