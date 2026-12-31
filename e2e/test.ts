import { test as base, expect } from '@playwright/test';

type Options = {
  /** What the page may report without failing the test, where it's the point of the test. */
  expected: RegExp | null;
  /** Hides that a robot drives the browser: the site leaves robots on the page they asked for. */
  asVisitor: boolean;
};

/** What stands in for Umami's script, which is the server's: the last event reported, on <html>. */
const umami = 'window.umami = { track: (event) => (document.documentElement.dataset.reported = event) }';

/** Also fails on anything the page reports: a script that throws, a missing file, the CSP refusing something. */
export const test = base.extend<Options & { reports: undefined }>({
  expected: [null, { option: true }],
  asVisitor: [false, { option: true }],
  reports: [
    async ({ page, expected, asVisitor }, use) => {
      const reports: string[] = [];
      const add = (text: string) => {
        if (!expected?.test(text)) reports.push(text);
      };
      page.on('pageerror', (error) => add(String(error)));
      page.on('console', (message) => {
        if (message.type() === 'error') add(`${message.text()} (${message.location().url})`);
      });
      if (asVisitor) {
        await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
      }
      await page
        .context()
        .route('**/stats/script.js', (route) => route.fulfill({ contentType: 'text/javascript', body: umami }));
      await use(undefined);
      expect(reports, 'reported by the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
