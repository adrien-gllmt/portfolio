import { content } from '../settings.ts';
import { expect, test } from '../test.ts';

test('the menu on a phone keeps the keyboard inside, and gives it back', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'larger screens show its links in the header');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Menu' });
  const menu = page.getByRole('navigation', { name: 'Principale' });

  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(menu.getByRole('link').first()).toBeFocused();
  await expect(page.locator('main')).toHaveAttribute('inert');

  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
  await expect(page.locator('main')).not.toHaveAttribute('inert');

  await button.click();
  await menu.getByRole('link', { name: 'Projets' }).click();
  await expect(page).toHaveURL('/projects/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projets');
});

test('a menu closed while it was still opening leaves the page usable', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'larger screens show its links in the header');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Menu' });
  await button.click();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page
    .getByRole('banner')
    .evaluate((header) => Promise.allSettled(header.getAnimations({ subtree: true }).map((a) => a.finished)));
  await expect(page.locator('main')).not.toHaveAttribute('inert');
});

test('the header leads everywhere on larger screens', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have the menu');
  await page.goto('/');
  const nav = page.getByRole('banner').getByRole('navigation', { name: 'Principale' });
  await nav.getByRole('link', { name: 'Blog' }).click();
  await expect(page).toHaveURL('/blog/');
  await expect(nav.getByRole('link', { name: 'Blog' })).toHaveAttribute('aria-current', 'page');
});

test('the first Tab leads to the content', async ({ page }) => {
  await page.goto('/projects/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('a project leads back to where it was opened from', async ({ page }) => {
  await page.goto('/projects/?tags=go');
  await page.locator(`a[href="/projects/${content.withPicture}/"]`).first().click();
  await expect(page).toHaveURL(`/projects/${content.withPicture}/`);
  await page.getByRole('main').getByRole('link', { name: 'Tous les projets' }).first().click();
  await expect(page).toHaveURL('/projects/?tags=go');

  await page.goto('/');
  await page.locator(`a[href="/projects/${content.withPicture}/"]`).first().click();
  await expect(page).toHaveURL(`/projects/${content.withPicture}/`);
  await page.getByRole('main').getByRole('link', { name: 'Accueil' }).first().click();
  await expect(page).toHaveURL('/');
});

test.describe('an address that leads nowhere', () => {
  test.use({ expected: /status of 404/ });

  for (const [lang, title, home, back] of [
    ['', 'Page introuvable', 'Retour à l’accueil', 'Page précédente'],
    ['/en', 'Page not found', 'Back to Home', 'Previous page'],
  ]) {
    test(`${lang}/nowhere/ says so, and leads back`, async ({ page }) => {
      const res = await page.goto(`${lang}/nowhere/`);
      expect(res?.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await page.getByRole('link', { name: home }).click();
      await expect(page).toHaveURL(`${lang}/`);

      await page.goto(`${lang}/blog/`);
      await page.goto(`${lang}/nowhere/`);
      await page.getByRole('link', { name: back }).click();
      await expect(page).toHaveURL(`${lang}/blog/`);
    });
  }

  test('the 404 page is not a page of its own', async ({ request }) => {
    for (const path of ['/404/', '/404.html', '/en/404/']) expect((await request.get(path)).status(), path).toBe(404);
  });
});

test('old addresses lead to the new ones', async ({ request }) => {
  const { redirect, renamed } = content;
  const moves = [
    [redirect.from, redirect.code, redirect.to],
    [`/projects/${renamed.from}/`, 308, `/projects/${renamed.to}/`],
    [`/en/projects/${renamed.from}`, 308, `/en/projects/${renamed.to}/`],
    [`/projects/${renamed.from}/?from=mail`, 308, `/projects/${renamed.to}/?from=mail`],
  ] as const;
  for (const [from, code, to] of moves) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect([res.status(), res.headers().location], from).toEqual([code, to]);
  }
  expect((await request.get(`/projects/${renamed.from}/`)).status()).toBe(200);
});
