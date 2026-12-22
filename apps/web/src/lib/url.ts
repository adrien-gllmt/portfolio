export function safeUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const clean = url.replace(/[\t\n\r]/g, '').replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '');
  if (!clean) return undefined;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(clean)?.[1].toLowerCase();
  return !scheme || ['http', 'https', 'mailto', 'tel'].includes(scheme) ? clean : undefined;
}
