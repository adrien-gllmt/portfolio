import { defineConfig, devices } from '@playwright/test';
import { addresses } from './settings.ts';

const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests',
  outputDir: 'results',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['list'], ['html', { open: 'never', outputFolder: 'report' }]] : 'list',
  use: {
    baseURL: addresses.site,
    // Nothing to download on Windows, which has Edge; CI installs the Chromium that comes with Playwright
    channel: ci ? undefined : 'msedge',
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
});
