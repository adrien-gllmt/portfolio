import type { Page } from '@playwright/test';
import { expect, test } from '../test.ts';

const items = (page: Page) => page.locator('[data-items] > li[data-tags]');
const shown = (page: Page) => items(page).filter({ visible: true });
const count = (page: Page) => page.locator('[data-count]');
const withTag = (page: Page, tag: string) => page.locator(`[data-items] > li[data-tags~="${tag}"]`).count();

test('filters the projects, and keeps the choice in the address', async ({ page }) => {
  await page.goto('/projects/');
  const total = await items(page).count();
  await expect(count(page)).toHaveText(`${total} projets`);

  const go = page.getByRole('button', { name: 'Go', exact: true });
  await go.click();
  const matching = await withTag(page, 'go');
  await expect(go).toHaveAttribute('aria-pressed', 'true');
  await expect(count(page)).toHaveText(`${matching} sur ${total} projets`);
  await expect(shown(page)).toHaveCount(matching);
  await expect(page).toHaveURL('/projects/?tags=go');

  await page.reload();
  await expect(go).toHaveAttribute('aria-pressed', 'true');
  await expect(shown(page)).toHaveCount(matching);

  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  await expect(count(page)).toHaveText(`${total} projets`);
  await expect(page).toHaveURL('/projects/');
});

test('two filters of a group add up, and two groups narrow down', async ({ page }) => {
  await page.goto('/projects/');
  await page.getByRole('button', { name: 'Go', exact: true }).click();
  await page.getByRole('button', { name: 'Python', exact: true }).click();
  const either = await page.locator('li[data-tags~="go"], li[data-tags~="python"]').count();
  await expect(shown(page)).toHaveCount(either);

  await page.getByRole('button', { name: 'React', exact: true }).click();
  const both = await page.locator('li[data-tags~="react"]:is([data-tags~="go"], [data-tags~="python"])').count();
  await expect(shown(page)).toHaveCount(both);
});

test('says when nothing matches, and starts over', async ({ page }) => {
  await page.goto('/projects/?tags=csharp,vue');
  await expect(shown(page)).toHaveCount(0);
  await expect(page.getByText('Aucun projet ne réunit ces critères.')).toBeVisible();
  await page.getByRole('button', { name: 'Effacer les filtres' }).last().click();
  await expect(shown(page)).not.toHaveCount(0);
});

test('splits a long list into pages', async ({ page }) => {
  await page.goto('/projects/');
  const total = await items(page).count();
  const first = await shown(page).count();
  expect(first).toBeLessThan(total);

  const pager = page.getByRole('navigation', { name: 'Pages' });
  await pager.getByRole('link', { name: 'Page 2' }).click();
  await expect(shown(page)).toHaveCount(Math.min(first, total - first));
  await expect(page).toHaveURL('/projects/?page=2');
  await expect(pager.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#results')).toBeFocused();
});

test('sorts the posts by topic and by language', async ({ page }) => {
  await page.goto('/en/blog/');
  await page.getByLabel('Written in').selectOption({ label: 'Français' });
  const french = await shown(page).count();
  expect(french).toBeGreaterThan(0);
  await expect(shown(page).locator('[lang="fr"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Accessibility', exact: true }).click();
  expect(await shown(page).count()).toBeLessThanOrEqual(french);
});
