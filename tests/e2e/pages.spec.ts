import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const [locale, title, back] of [
  ['es', 'Norte Viajes', 'Ver el caso'],
  ['en', 'Norte Viajes', 'See the case'],
] as const) {
  test(`el caso de estudio de Norte existe en /${locale} y se llega desde la home`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/`);
    const link = page.locator('#trabajo').getByRole('link', { name: back });
    await expect(link).toHaveAttribute('href', `/${locale}/trabajo/norte`);
    const response = await page.goto(`/${locale}/trabajo/norte`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByText(locale === 'es' ? 'Concepto' : 'Concept').first()).toBeVisible();
  });
}

test('el caso de estudio no menciona a clientes reales', async ({ page }) => {
  await page.goto('/es/trabajo/norte');
  await expect(page.locator('body')).not.toContainText(/apex/i);
});

for (const [locale, title] of [
  ['es', 'Privacidad'],
  ['en', 'Privacy'],
] as const) {
  test(`la política de privacidad existe en /${locale} y se enlaza desde el pie`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/`);
    await expect(page.getByRole('contentinfo').getByRole('link', { name: title })).toHaveAttribute(
      'href',
      `/${locale}/privacidad`,
    );
    const response = await page.goto(`/${locale}/privacidad`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  });
}

for (const path of ['/es/trabajo/norte', '/en/privacidad']) {
  test(`${path} cumple WCAG A/AA`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}
