import { linkToken } from '@portfolio/shared/preview-token';
import { addresses, admin, content, previewSecret } from '../settings.ts';
import { expect, test } from '../test.ts';

test.skip(({ isMobile }) => isMobile, 'the CMS is for a computer');

const { draft, picture } = content;

test('its first admin signs in and finds the content', async ({ page }) => {
  await page.goto(`${addresses.cms}/admin`);
  await page.getByLabel('Email').fill(admin.email);
  await page.getByLabel('Password').fill(admin.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveTitle(/^Dashboard/);
  await page.goto(`${addresses.cms}/admin/collections/projects?search=${encodeURIComponent(draft.title)}`);
  await expect(page.getByRole('link', { name: draft.title })).toBeVisible();
});

test.describe('a draft', () => {
  test.use({ expected: /status of 40[14]/ });

  test('stays out of the site and out of the API', async ({ request }) => {
    const res = await request.get(`${addresses.cms}/api/projects?where[slug][equals]=${draft.slug}`);
    expect((await res.json()).docs).toEqual([]);
    expect((await request.get(`/projects/${draft.slug}/`)).status()).toBe(404);
  });

  test('shows in the preview, only to who opens it from the CMS', async ({ page }) => {
    const address = new URL(`projects/${draft.slug}/`, addresses.preview).href;
    expect((await page.goto(address))?.status()).toBe(401);
    await page.goto(`${address}?preview=${linkToken(previewSecret)}`);
    await expect(page).toHaveURL(address);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(draft.title);
  });
});

test('a picture uploaded to it is on the site, resized, with its text in each language', async ({ page }) => {
  for (const [path, alt] of [
    ['', picture.fr],
    ['/en', picture.en],
  ]) {
    await page.goto(`${path}/projects/`);
    const cover = page.getByRole('main').getByRole('img', { name: alt });
    await cover.scrollIntoViewIfNeeded();
    const src = await cover.evaluate((img: HTMLImageElement) => img.decode().then(() => img.currentSrc));
    expect((await page.request.get(src)).headers()['content-type']).toBe('image/webp');
  }
});
