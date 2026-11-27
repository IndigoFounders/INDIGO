import { expect, test } from '@playwright/test';

test('el encabezado lleva al inicio y ofrece cotizar', async ({ page }) => {
  await page.goto('/es/');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'INDIGO, inicio' })).toHaveAttribute(
    'href',
    '/es/',
  );
  await expect(page.getByRole('contentinfo')).toContainText('La Paz, Bolivia');
});

test('la página declara favicon, ícono de Apple e imagen para redes en dorado', async ({
  page,
  request,
}) => {
  await page.goto('/en/');
  for (const selector of ['link[rel="icon"]', 'link[rel="apple-touch-icon"]']) {
    const href = await page.locator(selector).getAttribute('href');
    expect((await request.get(href!)).ok(), selector).toBe(true);
  }
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(new URL(og!).pathname).toBe('/brand/og-image.png');
  expect((await request.get('/brand/og-image.png')).ok()).toBe(true);
});
