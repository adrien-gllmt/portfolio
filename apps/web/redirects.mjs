// @ts-check
import { existsSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultLanguage, languages } from '@portfolio/shared/languages';
import { documentPath, pageCollections, redirectCodes } from '@portfolio/shared/paths';

/** @typedef {import('@portfolio/cms/types').Redirect} Redirect */
/** @typedef {{ code: string, location: string }} Entry */
/** @typedef {{ location: string } | { skip: string }} Target */

const codes = /** @type {readonly string[]} */ (redirectCodes);
const collections = /** @type {readonly string[]} */ (pageCollections);

/** @param {string} path */
function normalized(path) {
  let p = path.trim();
  try {
    p = decodeURI(p);
  } catch {}
  p = p.replace(/\/{2,}/g, '/');
  return p.startsWith('/') ? p : `/${p}`;
}

// What nginx's $uri can hold, and what a quoted string in its configuration can
const matchable = (/** @type {string} */ path) => /^\/[^\s"'\\$?#]*$/.test(path) && !/(^|\/)\.\.?(\/|$)/.test(path);

const languageOf = (/** @type {string} */ path) =>
  languages.find(({ code }) => code !== defaultLanguage && (path === `/${code}` || path.startsWith(`/${code}/`)))
    ?.code ?? defaultLanguage;

/** @param {string} dist */
function builtIn(dist) {
  const file = (/** @type {string} */ f) => existsSync(f) && statSync(f).isFile();
  return (/** @type {string} */ path) => {
    const p = path.replace(/^\/+|\/+$/g, '');
    return (p !== '' && file(join(dist, p))) || file(join(dist, p, 'index.html'));
  };
}

// Query strings come along, unless the target has its own
function forNginx(/** @type {string} */ location) {
  const safe = location.replaceAll('\\', '%5C').replaceAll('"', '%22').replaceAll('$', '%24');
  if (safe.includes('?')) return safe;
  const hash = safe.indexOf('#');
  return hash === -1 ? `${safe}$is_args$args` : `${safe.slice(0, hash)}$is_args$args${safe.slice(hash)}`;
}

/**
 * @param {Redirect['to']} to
 * @param {string} lang
 * @param {(path: string) => boolean} built
 * @param {string | undefined} site
 * @returns {Target}
 */
function targetOf(to, lang, built, site) {
  if (to?.type === 'reference') {
    const ref = to.reference;
    const page = ref?.value;
    if (!ref || typeof page !== 'object' || !page?.slug || !collections.includes(ref.relationTo)) {
      return { skip: 'its page is unpublished' };
    }
    const path = documentPath(ref.relationTo, page.slug, lang);
    return built(path) ? { location: path } : { skip: `${path} isn't built` };
  }
  let address = to?.url?.trim() ?? '';
  if (!address) return { skip: 'it leads nowhere' };
  if (!address.startsWith('/')) {
    const url = URL.canParse(address) ? new URL(address) : null;
    if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:'))
      return { skip: `${address} isn't a web address` };
    if (!site || url.origin !== new URL(site).origin) return { location: url.href };
    address = url.pathname + url.search + url.hash;
  }
  const [path = '/'] = address.split(/[?#]/);
  if (!built(normalized(path))) return { skip: `${path} isn't built` };
  return { location: encodeURI(normalized(address)) };
}

/** @param {string} cmsUrl */
async function fetchRedirects(cmsUrl) {
  const url = new URL('/api/redirects', cmsUrl);
  url.searchParams.set('pagination', 'false');
  url.searchParams.set('depth', '1');
  for (const collection of collections) url.searchParams.set(`populate[${collection}][slug]`, 'true');
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch((e) => {
    throw new Error(`The CMS doesn't answer at ${cmsUrl} for the redirects (${e.cause?.code ?? e.message})`);
  });
  if (!res.ok) throw new Error(`The CMS answered ${res.status} for ${url.pathname}${url.search}`);
  return /** @type {{ docs: Redirect[] }} */ (await res.json()).docs;
}

/**
 * Each old address nginx should answer, with and without its last slash; a redirect from a page
 * the site has, or to one it doesn't, is left out.
 *
 * @param {Redirect[]} redirects
 * @param {(path: string) => boolean} built
 * @param {string | undefined} site
 * @param {(message: string) => void} warn
 */
function addresses(redirects, built, site, warn) {
  /** @type {Map<string, Entry>} */
  const entries = new Map();
  /** @type {[string, Entry][]} */
  const variants = [];
  for (const redirect of redirects) {
    const from = normalized(redirect.from);
    const skip = (/** @type {string} */ why) => warn(`Left out the redirect from ${redirect.from}: ${why}`);
    if (!matchable(from)) skip("nginx can't match that address");
    else if (built(from)) skip('a page lives there');
    else if (!codes.includes(redirect.type)) skip(`nginx doesn't answer ${redirect.type}`);
    else if (entries.has(from)) skip('another redirect starts there');
    else {
      const target = targetOf(redirect.to, languageOf(from), built, site);
      if ('skip' in target) skip(target.skip);
      else {
        const entry = { code: redirect.type, location: forNginx(target.location) };
        entries.set(from, entry);
        const last = from.slice(from.lastIndexOf('/') + 1);
        if (from !== '/' && !last.includes('.'))
          variants.push([from.endsWith('/') ? from.slice(0, -1) : `${from}/`, entry]);
      }
    }
  }
  for (const [path, entry] of variants) if (!entries.has(path) && !built(path)) entries.set(path, entry);
  return entries;
}

/** @param {Map<string, Entry>} entries */
function nginxConf(entries) {
  // nginx won't load a map whose longest key, plus two pointers, doesn't fit in one bucket
  const longest = Math.max(0, ...[...entries.keys()].map((path) => Buffer.byteLength(path)));
  const bucket = Math.max(64, Math.ceil((16 + Math.ceil((longest + 2) / 8) * 8) / 64) * 64);
  const lines = (/** @type {(entry: Entry) => string} */ value) =>
    [...entries].map(([path, entry]) => `    "${path}" ${value(entry)};\n`).join('');
  return (
    `# Written by the site's build (apps/web/redirects.mjs) from the CMS's redirects\n` +
    `map_hash_bucket_size ${bucket};\n\n` +
    `map $uri $redirect_code {\n${lines((e) => e.code)}}\n\n` +
    `map $uri $redirect_to {\n${lines((e) => `"${e.location}"`)}}\n`
  );
}

/**
 * Writes the CMS's redirects as two nginx maps, which apps/web/nginx.conf answers from.
 *
 * @param {{ cmsUrl: string }} options
 * @returns {import('astro').AstroIntegration}
 */
export function redirects({ cmsUrl }) {
  /** @type {URL} */
  let root;
  /** @type {string | undefined} */
  let site;
  return {
    name: 'portfolio:redirects',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = config.root;
        site = config.site;
      },
      'astro:build:done': async ({ dir, logger }) => {
        const list = await fetchRedirects(cmsUrl);
        const entries = addresses(list, builtIn(fileURLToPath(dir)), site, (message) => logger.warn(message));
        const out = new URL('dist-nginx/', root);
        await mkdir(out, { recursive: true });
        await writeFile(new URL('redirects.conf', out), nginxConf(entries));
        logger.info(`${entries.size} addresses redirected, from ${list.length} redirects: dist-nginx/redirects.conf`);
      },
    },
  };
}
