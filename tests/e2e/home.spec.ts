import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const [locale, title, quote] of [
  ['es', 'Construimos lo que imaginas', 'Cotizar proyecto'],
  ['en', 'We build what you imagine', 'Get a quote'],
] as const) {
  test(`la home responde en /${locale}`, async ({ page }) => {
    const response = await page.goto(`/${locale}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    const quoteLinks = page.getByRole('link', { name: quote });
    await expect(quoteLinks.first()).toHaveAttribute('href', `/${locale}/cotizar`);
  });

  test(`/${locale} cumple WCAG A/AA`, async ({ page }) => {
    await page.goto(`/${locale}/`);
    // Recorre la página como un visitante (la línea del proceso y las palabras reaccionan al scroll).
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= height; y += 500) await page.mouse.wheel(0, 500);
    await page.waitForTimeout(1000);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}

test('la raíz redirige según el idioma del navegador', async ({ browser }) => {
  const english = await browser.newContext({ extraHTTPHeaders: { 'Accept-Language': 'en-US,en' } });
  const page = await english.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
  await english.close();
});

test('el selector de idioma cambia de español a inglés', async ({ page }) => {
  await page.goto('/es/');
  await page.getByRole('navigation', { name: 'Idioma' }).getByRole('link', { name: 'EN' }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
