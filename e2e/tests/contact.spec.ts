import type { Page } from '@playwright/test';
import { addresses, inbox } from '../settings.ts';
import { expect, test } from '../test.ts';

const send = (page: Page) => page.getByRole('button', { name: 'Envoyer le message' });
const notice = (page: Page, id: string) => page.locator(`[data-notice="${id}"]`);

async function fill(page: Page, subject: string) {
  await page.getByLabel('Nom').fill('Ada Lovelace');
  await page.getByLabel('E-mail').fill('ada@example.org');
  await page.getByLabel('Objet').fill(subject);
  await page.getByLabel('Message', { exact: true }).fill('Bonjour,\n\nUn message d’essai.');
}

test('points out mistakes, and lets go of them once fixed', async ({ page }) => {
  await page.goto('/#contact');
  await send(page).click();
  const name = page.getByLabel('Nom');
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription('Indiquez votre nom.');
  await page.getByLabel('E-mail').fill('ada');
  await expect(page.getByLabel('E-mail')).toHaveAccessibleDescription(/comme nom@exemple\.fr/);

  await fill(page, '');
  await expect(page.locator('form [aria-invalid]')).toHaveCount(0);
});

test.describe('when the CMS cannot take the message', () => {
  test.use({ expected: /Failed to load resource/ });

  test('says so, and keeps what was written', async ({ page }) => {
    await page.goto('/#contact');
    await fill(page, 'Essai');

    await page.route('**/api/contact', (route) => route.abort());
    await send(page).click();
    await expect(notice(page, 'failed')).toBeVisible();
    await expect(page.getByLabel('Nom')).toHaveValue('Ada Lovelace');

    await page.route('**/api/contact', (route) => route.fulfill({ status: 429, json: { ok: false } }));
    await send(page).click();
    await expect(notice(page, 'too-many')).toBeVisible();
    await expect(notice(page, 'failed')).toBeHidden();
    await notice(page, 'too-many').getByRole('button', { name: 'Fermer' }).click();
    await expect(notice(page, 'too-many')).toBeHidden();
  });
});

test.describe('a message', () => {
  test.skip(({ isMobile }) => isMobile, 'the CMS takes five in a row from one address');

  /** The email the CMS sent about it, from the mail server that catches them all. */
  async function email(subject: string) {
    const url = `${addresses.mail}/api/v1/search?query=${encodeURIComponent(`subject:"${subject}"`)}`;
    const found = async () => (await (await fetch(url)).json()).messages;
    await expect.poll(found, { message: 'the email about the message', timeout: 15_000 }).toHaveLength(1);
    const [{ ID }] = await found();
    return (await fetch(`${addresses.mail}/api/v1/message/${ID}`)).json();
  }

  test('reaches the inbox, and can be answered', async ({ page }) => {
    const subject = `Essai ${Date.now()}`;
    await page.goto('/#contact');
    await fill(page, subject);
    // Faster than anyone types, the CMS takes it for spam
    await page.waitForTimeout(3000);
    await send(page).click();
    await expect(notice(page, 'sent')).toBeVisible();
    await expect(page.getByLabel('Nom')).toHaveValue('');
    await expect(page.locator('html')).toHaveAttribute('data-reported', 'Message sent');

    const { To, ReplyTo, Text } = await email(subject);
    expect(To).toMatchObject([{ Address: inbox }]);
    expect(ReplyTo).toMatchObject([{ Name: 'Ada Lovelace', Address: 'ada@example.org' }]);
    expect(Text).toContain('Un message d’essai.');
  });

  test.describe('without JavaScript', () => {
    test.use({
      javaScriptEnabled: false,
      // A visitor of its own; the other test can't be, as CORS refuses the header to a script
      extraHTTPHeaders: { 'x-real-ip': `2001:db8:${Math.floor(Math.random() * 0xffff).toString(16)}::1` },
    });

    test('reaches it too, and the page says so', async ({ page }) => {
      const subject = `Essai sans JavaScript ${Date.now()}`;
      await page.goto('/');
      await fill(page, subject);
      await send(page).click();
      await expect(page).toHaveURL('/#contact-sent');
      await expect(notice(page, 'sent')).toBeVisible();
      expect(await email(subject)).toMatchObject({ ReplyTo: [{ Address: 'ada@example.org' }] });
    });
  });
});
