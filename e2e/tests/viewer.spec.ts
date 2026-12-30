import type { Page } from '@playwright/test';
import { addresses, content } from '../settings.ts';
import { expect, test } from '../test.ts';

const path = '/projects/portfolio/';
const files = ['portfolio-old-new.webp', 'portfolio-palette-fonts.webp', 'portfolio-server.webp'];
const second = '#image-2-portfolio-palette-fonts';

const inText = (page: Page) => page.getByRole('main').getByRole('button', { name: 'Agrandir' });
const viewer = (page: Page) => page.getByRole('dialog', { name: 'Images' });
const button = (page: Page, name: string) => viewer(page).getByRole('button', { name, exact: true });
const shown = (page: Page) => viewer(page).getByRole('img');
const shows = (page: Page, n: number) =>
  expect(viewer(page).getByRole('status')).toHaveText(`Image ${n} sur ${files.length}, ${files[n - 1]}`);
/** The picture's width, once it has stopped moving. */
const width = (page: Page) =>
  shown(page).evaluate(async (el) => {
    const moving = el.getAnimations();
    await Promise.allSettled(moving.map((a) => a.finished));
    return el.getBoundingClientRect().width;
  });

test('a picture opens above the page and leads to the others, then the page is as it was', async ({ page }) => {
  await page.goto(path);
  await inText(page).nth(1).click();
  await shows(page, 2);
  await expect(page).toHaveURL(path + second);

  await button(page, 'Image suivante').click();
  await shows(page, 3);
  await expect(button(page, 'Image suivante')).toBeDisabled();
  await button(page, files[0]).click();
  await shows(page, 1);
  await expect(button(page, 'Image précédente')).toBeDisabled();
  await page.keyboard.press('ArrowRight');
  await shows(page, 2);
  await expect(shown(page)).toHaveCount(1);
  expect(await shown(page).evaluate((el) => el.querySelector('img')?.naturalWidth)).toBeGreaterThan(0);

  await page.keyboard.press('Escape');
  await expect(viewer(page)).toBeHidden();
  await expect(page).toHaveURL(path);
  await expect(inText(page).nth(1)).toBeFocused();
});

for (const [lang, close] of [
  ['', 'Fermer'],
  ['/en', 'Close'],
]) {
  test(`a shared link opens ${lang}${path} on its picture`, async ({ page }) => {
    await page.goto(lang + path + second);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('status')).toContainText(files[1]);
    await dialog.getByRole('button', { name: close, exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(lang + path);
  });
}

test('Back closes it, and Forward opens it again', async ({ page }) => {
  await page.goto(path);
  await inText(page).nth(1).click();
  await button(page, 'Image suivante').click();
  await shows(page, 3);
  await page.goBack();
  await expect(viewer(page)).toBeHidden();
  await expect(page).toHaveURL(path);
  await page.goForward();
  await shows(page, 3);
});

test('zooms with its buttons, and at a press on the picture', async ({ page }) => {
  await page.goto(path + second);
  await shows(page, 2);
  await expect(button(page, 'Dézoomer')).toBeDisabled();
  const fitted = await width(page);
  await button(page, 'Zoomer').click();
  expect(await width(page)).toBeGreaterThan(fitted * 1.05);
  await button(page, 'Dézoomer').click();
  expect(await width(page)).toBeCloseTo(fitted, 0);
  await expect(button(page, 'Dézoomer')).toBeDisabled();

  await shown(page).click();
  expect(await width(page)).toBeGreaterThan(fitted * 1.05);
  // From one picture to the next, the zoom starts again
  await button(page, files[2]).click();
  await shows(page, 3);
  await expect(button(page, 'Dézoomer')).toBeDisabled();
});

test('the original is downloaded under its own name', async ({ page }) => {
  await page.goto(path + second);
  const download = page.waitForEvent('download');
  await viewer(page).getByRole('link', { name: 'Télécharger' }).click();
  expect((await download).suggestedFilename()).toBe(files[1]);
});

test('its link is copied', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'phones open their own menu to share it');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(path + second);
  await button(page, 'Partager le lien').click();
  await expect(viewer(page).getByRole('status')).toHaveText('Lien copié');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(addresses.site + path + second);
});

test('a swipe leads to the next picture', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'for touch screens');
  const screen = await context.newCDPSession(page);
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
    screen.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 400 }] });
  await page.goto(path + second);
  await shows(page, 2);
  await finger('touchStart', 300);
  for (const x of [270, 230, 180, 120]) await finger('touchMove', x);
  await finger('touchEnd');
  await shows(page, 3);
});

test('a picture kept out of it in the CMS stays in the text, and one on its own has no arrows', async ({ page }) => {
  await page.goto(`/projects/${content.withPicture}/`);
  await expect(page.getByRole('main').getByRole('figure').getByRole('img', { name: content.picture.fr })).toHaveCount(
    2,
  );
  await expect(inText(page)).toHaveCount(1);
  await inText(page).click();
  await expect(shown(page)).toBeVisible();
  await expect(viewer(page).getByRole('button', { name: /image/i })).toHaveCount(0);
});
