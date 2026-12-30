import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { content } from '../settings.ts';
import { expect, test } from '../test.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' }, expected: /status of 404/ });

const themes = [
  ['dark', 'night'],
  ['light', 'day'],
] as const;

/** Holds what's on screen to the WCAG's A and AA rules, in both themes. */
async function check(page: Page) {
  for (const [colorScheme, theme] of themes) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    // Halfway from one theme to the other, a colour can be hard to read
    await page.evaluate(() => {
      const fading = document.getAnimations().filter((a) => a instanceof CSSTransition);
      return Promise.allSettled(fading.map((a) => a.finished)).then(() => {});
    });
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    const found = violations.map(({ id, help, nodes }) => ({ id, help, at: nodes.map((n) => n.target.join(' ')) }));
    expect.soft(found, `in the ${theme} theme`).toEqual([]);
  }
}

/** The text that runs past the edges of the screen; a box that scrolls sideways may hold some. */
const cutOff = (page: Page) =>
  page.evaluate(() => {
    const scrolls = (el: Element | null): boolean =>
      !!el && (/auto|scroll/.test(getComputedStyle(el).overflowX) || scrolls(el.parentElement));
    const found: string[] = [];
    const range = document.createRange();
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode;
      const el = text.parentElement;
      if (!text.textContent?.trim() || !el?.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        continue;
      if (el.closest('[aria-hidden="true"], .sr-only') || scrolls(el)) continue;
      range.selectNodeContents(text);
      const { left, right } = range.getBoundingClientRect();
      if (left < -1 || right > document.documentElement.clientWidth + 1) found.push(text.textContent.trim());
    }
    return found;
  });

const paths = [
  '/',
  '/projects/',
  '/projects/portfolio/',
  `/projects/${content.withPicture}/`,
  '/blog/',
  '/blog/post-1/',
  '/nowhere/',
];
for (const lang of ['', '/en']) {
  for (const path of paths) {
    test(`${lang}${path}`, async ({ page }) => {
      await page.goto(lang + path);
      await check(page);
      expect(await cutOff(page), 'cut off by the edge of the screen').toEqual([]);
    });
  }
}

test('the menu on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'larger screens show its links in the header');
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await check(page);
});

test('the picture viewer', async ({ page }) => {
  await page.goto('/projects/portfolio/#image-2-portfolio-palette-fonts');
  await expect(page.getByRole('dialog').getByRole('img')).toBeVisible();
  await check(page);
  expect(await cutOff(page), 'cut off by the edge of the screen').toEqual([]);

  // A computer's browser zoomed to 400 %
  await page.setViewportSize({ width: 320, height: 256 });
  await check(page);
  expect(await cutOff(page), 'cut off by the edge of the screen').toEqual([]);
});

test('the contact form, with mistakes and with an answer', async ({ page }) => {
  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Envoyer le message' }).click();
  await expect(page.getByLabel('Nom')).toHaveAttribute('aria-invalid', 'true');
  await check(page);

  await page.goto('/en/#contact-sent');
  await expect(page.locator('[data-notice="sent"]')).toBeVisible();
  await check(page);
});

test('a list where nothing matches the filters', async ({ page }) => {
  await page.goto('/projects/?tags=vbnet,php,react');
  await expect(page.getByText('Aucun projet ne réunit ces critères.')).toBeVisible();
  await check(page);
});

for (const path of [...paths, '/en/']) {
  test(`${path} with larger text`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "zoomed that far, a computer's browser shows the phone's layout");
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(path);
    const root = (property: string, value: string) =>
      page.evaluate(([name, value]) => document.documentElement.style.setProperty(name, value), [property, value]);
    const height = () => page.evaluate(() => document.body.offsetHeight);
    const usual = await height();

    for (const size of ['130%', '200%']) {
      await root('text-size-adjust', size);
      expect(await height(), `the page with its letters at ${size}`).toBeGreaterThan(usual);
      expect.soft(await cutOff(page), `cut off with the letters at ${size}`).toEqual([]);
    }
    await root('text-size-adjust', '');

    await root('font-size', '200%');
    expect.soft(await cutOff(page), "cut off with the browser's text size at 200 %").toEqual([]);
    await root('font-size', '');

    await page.setViewportSize({ width: 180, height: 390 });
    expect.soft(await cutOff(page), 'cut off with the page zoomed to 200 %').toEqual([]);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, 'the page zoomed to 200 % scrolls sideways').toBe(180);
  });
}
