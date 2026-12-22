import { expect, test } from '../test.ts';

test.skip(({ isMobile }) => isMobile, 'the same scripts, behind the menu');

test.describe('the theme', () => {
  test.use({ colorScheme: 'light' });

  test('follows the device until one is chosen, then stays', async ({ page }) => {
    const html = page.locator('html');
    await page.goto('/');
    await expect(html).toHaveAttribute('data-theme', 'day');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'night');

    await page.getByRole('banner').getByRole('button', { name: 'Passer au thème clair' }).click();
    await expect(html).toHaveAttribute('data-theme', 'day');
    await expect(page.getByRole('banner').getByRole('button', { name: 'Passer au thème sombre' })).toBeVisible();
    await page.goto('/blog/');
    await expect(html).toHaveAttribute('data-theme', 'day');
  });
});

test('the language button leads to the same page, and is remembered', async ({ page }) => {
  await page.goto('/projects/');
  await page.getByRole('banner').getByRole('button', { name: 'Langue' }).click();
  await page.getByRole('banner').getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL('/en/projects/');
  await page.goto('/blog/');
  await expect(page).toHaveURL('/en/blog/');
});

test.describe('a first visit from a browser in English', () => {
  test.use({ locale: 'en-GB' });

  test('stays where a robot asked to be', async ({ page }) => {
    await page.goto('/blog/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });

  test.describe('by a person', () => {
    test.use({ asVisitor: true });

    test('goes to the English page, with what follows the address', async ({ page }) => {
      await page.goto('/blog/?tags=design#results');
      await expect(page).toHaveURL('/en/blog/?tags=design#results');
    });
  });
});
