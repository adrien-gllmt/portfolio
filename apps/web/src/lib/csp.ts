// Astro hashes the scripts it bundles, not inline ones: these add their own hashes to the page's policy.
// Preview mode has no policy, and calling Astro's CSP API there logs a warning on every page.

import { PREVIEW } from 'astro:env/server';
import { createHash } from 'node:crypto';
import type { AstroGlobal } from 'astro';

const digest = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}` as const;

export function inlineScript(astro: AstroGlobal, code: string): string {
  if (!PREVIEW) astro.csp?.insertScriptHash(digest(code));
  return code;
}

export function inlineStyle(astro: AstroGlobal, css: string): string {
  if (!PREVIEW) astro.csp?.insertStyleHash({ hash: digest(css), kind: 'element' });
  return css;
}
