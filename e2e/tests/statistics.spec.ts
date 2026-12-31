import { statisticsId } from '../settings.ts';
import { expect, test } from '../test.ts';

test('every page is counted, under the number of the site', async ({ page }) => {
  for (const path of ['/', '/en/', '/projects/']) {
    await page.goto(path);
    await expect(page.locator('script[src="/stats/script.js"]')).toHaveAttribute('data-website-id', statisticsId);
    const settings = await page.evaluate(() => (window as { umamiConfig?: object }).umamiConfig);
    // Sent to the site itself, and neither the filters nor the picture viewer count as new pages
    expect(settings).toMatchObject({ hostUrl: '/stats', excludeSearch: true, excludeHash: true });
  }
});

test('a page works without waiting for Umami', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the same scripts, behind the menu');
  // As when it hangs: asked, and never answering
  await page.route('**/stats/script.js', () => {});
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('banner').getByRole('button', { name: 'Passer au thème sombre' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
});
