import { expect, test } from '@playwright/test';

const bar = '.site-header .bar';

test('la barra de navegación flota separada del borde y es redondeada', async ({ page }) => {
  await page.goto('/es/');
  await page.mouse.wheel(0, 1500);
  const box = await page.locator(bar).boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.y).toBeGreaterThan(4);
  expect(box!.x).toBeGreaterThan(4);
  expect(box!.x + box!.width).toBeLessThan(viewport.width - 4);
  const radius = await page
    .locator(bar)
    .evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  expect(radius).toBeGreaterThanOrEqual(24);
});

test('el reflejo de la barra sigue al cursor', async ({ page, hasTouch }) => {
  await page.goto('/es/');
  const box = (await page.locator(bar).boundingBox())!;
  await page.mouse.move(box.x + 120, box.y + 10);
  const rx = () => page.locator(bar).evaluate((el) => el.style.getPropertyValue('--rx'));
  if (hasTouch) expect(await rx()).toBe('');
  else await expect.poll(rx).toBe('120px');
});

test('el menú móvil abierto cubre la pantalla bajo la barra', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo móvil');
  await page.goto('/es/');
  await page.locator('.menu astro-island:not([ssr])').waitFor();
  await page.getByRole('button', { name: 'Menú', exact: true }).click();
  const panel = (await page.locator('#mobile-menu').boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(panel.width).toBeGreaterThanOrEqual(viewport.width - 1);
  await expect(page.getByRole('button', { name: 'Menú', exact: true })).toBeInViewport();
});

test('un enlace del menú móvil cierra el panel, libera el scroll y llega a la sección', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'solo móvil');
  await page.goto('/es/');
  await page.locator('.menu astro-island:not([ssr])').waitFor();
  await page.getByRole('button', { name: 'Menú', exact: true }).click();
  await page.locator('#mobile-menu').getByRole('link', { name: 'Equipo' }).click();

  await expect(page.locator('#mobile-menu')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
  await expect(page.locator('#equipo')).toBeInViewport();
});

test('al saltar a una sección, su inicio no queda bajo la barra flotante', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'en móvil los enlaces viven en el menú');
  await page.goto('/es/');
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Equipo' })
    .click();
  await expect(page.locator('#equipo')).toBeInViewport();
  const bar = (await page.locator('.site-header .bar').boundingBox())!;
  await expect
    .poll(async () => (await page.locator('#equipo').boundingBox())!.y)
    .toBeGreaterThanOrEqual(bar.y + bar.height);
});
