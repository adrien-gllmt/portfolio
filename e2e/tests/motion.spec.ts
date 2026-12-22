import type { Page } from '@playwright/test';
import { expect, test } from '../test.ts';

/** The animations that follow the scroll, and how many of them are complete. */
const following = (page: Page) =>
  page.evaluate(() => {
    const all = document.getAnimations().filter((a) => a.timeline !== document.timeline);
    return { all: all.length, complete: all.filter((a) => a.effect?.getComputedTiming().progress === 1).length };
  });

test('the shapes on Home are drawn as the page scrolls', async ({ page }) => {
  await page.goto('/');
  const atFirst = await following(page);
  expect(atFirst.all).toBeGreaterThan(0);
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  await expect.poll(async () => (await following(page)).complete).toBeGreaterThan(atFirst.complete);
});

test('nothing follows the scroll when the device asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect((await following(page)).all).toBe(0);
});
