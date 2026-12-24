import type { Page } from '@playwright/test';
import { expect, test } from '../test.ts';

/** The animations that follow the scroll, and how many of them are complete. */
const following = (page: Page) =>
  page.evaluate(() => {
    const all = document.getAnimations().filter((a) => a.timeline !== document.timeline);
    return { all: all.length, complete: all.filter((a) => a.effect?.getComputedTiming().progress === 1).length };
  });

/** The contact circles still to be drawn. */
const toDraw = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('#contact .arcs')].flatMap((arcs) =>
      arcs.getAnimations({ subtree: true }).map((a) => a.playState),
    ),
  );

test('the shapes on Home are drawn as the page scrolls', async ({ page }) => {
  await page.goto('/');
  const atFirst = await following(page);
  expect(atFirst.all).toBeGreaterThan(0);
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  await expect.poll(async () => (await following(page)).complete).toBeGreaterThan(atFirst.complete);
});

test('the contact circles are drawn once, when they come into view', async ({ page }) => {
  await page.goto('/');
  expect(await toDraw(page)).toEqual(Array(5).fill('paused'));

  const heading = page.getByRole('heading', { name: 'Contact' });
  const footer = page.getByRole('contentinfo');
  await heading.scrollIntoViewIfNeeded();
  await footer.scrollIntoViewIfNeeded();
  await heading.scrollIntoViewIfNeeded();
  await expect.poll(() => toDraw(page)).toEqual([]);

  await page.getByRole('banner').scrollIntoViewIfNeeded();
  await heading.scrollIntoViewIfNeeded();
  await footer.scrollIntoViewIfNeeded();
  expect(await toDraw(page)).toEqual([]);
});

test('nothing moves by itself or with the scroll when the device asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect((await following(page)).all).toBe(0);
  expect(await toDraw(page)).toEqual([]);
});
