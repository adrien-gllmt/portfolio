import { readFileSync } from 'node:fs';
import { defaultLanguage, languages } from '@portfolio/shared/languages';
import { redirectCodes } from '@portfolio/shared/paths';
import { expect, test } from 'vitest';

const conf = readFileSync(new URL('../nginx.conf', import.meta.url), 'utf8');

test.each(redirectCodes)('nginx answers the CMS’s %s redirects', (code) => {
  expect(conf).toContain(`if ($redirect_code = ${code}) { return ${code} $redirect_to; }`);
});

test.each(languages.map((l) => l.code).filter((code) => code !== defaultLanguage))(
  'a missing page under /%s/ gets the 404 page of its language',
  (code) => {
    expect(conf).toMatch(new RegExp(`~\\^/${code}/\\s+/${code}/404/index\\.html;`));
  },
);
