import { addresses } from '../settings.ts';
import { expect, test } from '../test.ts';

test.skip(({ isMobile }) => isMobile, 'the files are the same for every screen');

test('every page says what it is, and no link or file is missing', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const pages = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address);
  expect(pages).toContain(`${addresses.site}/`);
  expect(pages).toContain(`${addresses.site}/en/`);

  const ids = new Map<string, string[]>();
  const wanted = new Map<string, string>();
  for (const address of pages) {
    const res = await request.get(address);
    expect.soft(res.status(), address).toBe(200);
    const found = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const all = (selector: string, name: string) =>
          [...doc.querySelectorAll(selector)].map((el) => el.getAttribute(name) ?? '');
        return {
          lang: doc.documentElement.lang,
          title: doc.title,
          headings: doc.querySelectorAll('h1').length,
          description: all('meta[name="description"]', 'content').join(),
          robots: all('meta[name="robots"]', 'content').join(),
          canonical: all('link[rel="canonical"]', 'href'),
          languages: all('link[rel="alternate"][hreflang]', 'href'),
          ids: all('[id]', 'id'),
          addresses: [
            ...all('a[href], link[href]', 'href'),
            // Umami's script is the server's, not the site's
            ...all('[src]:not([data-website-id])', 'src'),
            ...all('[srcset]', 'srcset').flatMap((set) => set.split(',').map((part) => part.trim().split(' ')[0])),
          ],
        };
      },
      await res.text(),
    );
    const { pathname } = new URL(address);
    expect.soft(found, address).toMatchObject({
      lang: pathname.startsWith('/en/') ? 'en' : 'fr',
      title: expect.stringMatching(/\S/),
      headings: 1,
      description: expect.stringMatching(/\S/),
      robots: '',
      canonical: [address],
    });
    expect.soft(pages, `${address}: its other languages`).toEqual(expect.arrayContaining(found.languages));
    ids.set(address, found.ids);
    for (const to of found.addresses) wanted.set(new URL(to, address).href, address);
  }

  const answers = new Map<string, number>();
  for (const [to, from] of wanted) {
    const { origin, hash, href } = new URL(to);
    if (origin !== addresses.site) continue;
    const file = href.slice(0, href.length - hash.length);
    if (!answers.has(file)) answers.set(file, (await request.get(file)).status());
    expect.soft(answers.get(file), `${file}, from ${from}`).toBe(200);
    if (hash && ids.has(file)) expect.soft(ids.get(file), `${to}, from ${from}`).toContain(hash.slice(1));
  }
});

test('search engines find every page, and feed readers every post', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${addresses.site}/sitemap.xml`);
  for (const feed of ['/rss.xml', '/en/rss.xml']) {
    const res = await request.get(feed);
    expect(res.headers()['content-type']).toBe('application/rss+xml; charset=utf-8');
    expect(await res.text()).toContain('<item>');
  }
});

test('nginx sends its headers with every answer', async ({ page, request }) => {
  await page.goto('/');
  const script = await page.locator('script[src^="/_astro/"]').first().getAttribute('src');
  for (const path of ['/', '/nowhere/', '/robots.txt', script ?? '']) {
    expect((await request.get(path)).headers(), path).toMatchObject({
      'content-security-policy': "frame-ancestors 'none'",
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'cache-control': path === script ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
  }
});

test('the second web server answers like the first', async ({ request }) => {
  const [blue, green] = await Promise.all([request.get('/'), request.get(addresses.siteGreen)]);
  expect(await green.text()).toBe(await blue.text());
});
