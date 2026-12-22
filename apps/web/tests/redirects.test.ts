import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, expect, test, vi } from 'vitest';
import { redirects } from '../redirects.mjs';

const site = 'https://example.com';
const warn = vi.fn();
const folders: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  warn.mockClear();
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true });
});

const custom = (from: string, url: string, type = '308') => ({ from, to: { type: 'custom', url }, type });
const page = (from: string, value: unknown, relationTo = 'projects') => ({
  from,
  to: { type: 'reference', reference: { relationTo, value } },
  type: '308',
});

/** Builds with these pages and redirects, and reads back what nginx would answer. */
async function answers(pages: string[], docs: object[]) {
  const root = await mkdtemp(join(tmpdir(), 'redirects-'));
  folders.push(root);
  for (const path of pages) {
    await mkdir(join(root, 'dist', path), { recursive: true });
    await writeFile(join(root, 'dist', path, 'index.html'), '');
  }
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ docs }));
  const { hooks } = redirects({ cmsUrl: 'http://cms.test' });
  hooks['astro:config:done']?.({ config: { root: pathToFileURL(`${root}/`), site } } as never);
  await hooks['astro:build:done']?.({
    dir: pathToFileURL(`${join(root, 'dist')}/`),
    logger: { info: vi.fn(), warn },
  } as never);
  const conf = await readFile(join(root, 'dist-nginx', 'redirects.conf'), 'utf8');
  const map = (name: string) => {
    const body = conf.split(`map $uri ${name} {\n`)[1].split('\n}')[0];
    return [...body.matchAll(/^ {4}"(.*)" (?:"(.*)"|(\d+));$/gm)].map(([, path, text, code]) => [path, text ?? code]);
  };
  const codes = Object.fromEntries(map('$redirect_code'));
  return Object.fromEntries(map('$redirect_to').map(([path, to]) => [path, `${codes[path]} ${to}`]));
}

test('answers an old address with and without its last slash, and keeps the query', async () => {
  expect(await answers(['projects/new'], [page('/projects/old/', { slug: 'new' })])).toEqual({
    '/projects/old/': '308 /projects/new/$is_args$args',
    '/projects/old': '308 /projects/new/$is_args$args',
  });
});

test('leads to the page in the language of the old address', async () => {
  const pages = ['blog/new', 'en/blog/new'];
  const old = [page('/en/blog/old/', { slug: 'new' }, 'posts'), page('/english/', { slug: 'new' }, 'posts')];
  expect(await answers(pages, old)).toMatchObject({
    '/en/blog/old/': '308 /en/blog/new/$is_args$args',
    '/english/': '308 /blog/new/$is_args$args',
  });
});

test('leads out of the site, or to a place on a page', async () => {
  const list = [
    custom('/cv', 'https://files.example.org/cv?lang=fr', '302'),
    custom('/hire-me', '/#contact', '307'),
    custom('/here', `${site}/projects/#results`),
  ];
  expect(await answers(['', 'projects'], list)).toMatchObject({
    '/cv': '302 https://files.example.org/cv?lang=fr',
    '/hire-me': '307 /$is_args$args#contact',
    '/here': '308 /projects/$is_args$args#results',
  });
});

test('nothing in an address can end the string nginx reads, or name one of its variables', async () => {
  const target = 'https://example.org/";}return 200 "$host\\';
  const answer = (await answers([], [custom('/a', target)]))['/a'];
  expect(answer).toMatch(/^308 https:\/\/example\.org\//);
  expect(answer.replace('$is_args$args', '')).not.toMatch(/["$\\]/);
});

test.each([
  ['a page lives there', custom('/projects/', '/')],
  ["/gone/ isn't built", custom('/old/', '/gone/')],
  ["/projects/draft/ isn't built", page('/old/', { slug: 'draft' })],
  ['its page is unpublished', page('/old/', 12)],
  ['it leads nowhere', custom('/old/', ' ')],
  ["javascript:alert(1) isn't a web address", custom('/old/', 'javascript:alert(1)')],
  ["nginx doesn't answer 303", custom('/old/', '/', '303')],
  ["nginx can't match that address", custom('/old "address"', '/')],
  ["nginx can't match that address", custom('/a/../projects/', '/')],
])('leaves a redirect out when %s', async (why, redirect) => {
  expect(await answers(['', 'projects'], [redirect])).toEqual({});
  expect(warn).toHaveBeenCalledExactlyOnceWith(`Left out the redirect from ${redirect.from}: ${why}`);
});

test('the first redirect from an address wins', async () => {
  const list = [custom('/old', '/projects/'), custom('/old', '/')];
  expect((await answers(['', 'projects'], list))['/old']).toBe('308 /projects/$is_args$args');
});

test('fails the build when the CMS does not answer', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 503 }));
  const { hooks } = redirects({ cmsUrl: 'http://cms.test' });
  const built = hooks['astro:build:done']?.({ dir: pathToFileURL(tmpdir()), logger: { info: vi.fn(), warn } } as never);
  await expect(built).rejects.toThrow('The CMS answered 503');
});
