import { expect, test } from '../test.ts';

test('phones have the short About text, larger screens the full one', async ({ page, isMobile }) => {
  await page.goto('/');
  const about = page.getByRole('region', { name: 'À propos' });
  const [shown, both] = await Promise.all(
    [about.getByRole('paragraph'), about.locator('p')].map(async (p) => (await p.allTextContents()).join('').length),
  );
  const [least, most] = isMobile ? [0, 0.5] : [0.5, 1];
  expect(shown / both).toBeGreaterThan(least);
  expect(shown / both).toBeLessThan(most);
});
