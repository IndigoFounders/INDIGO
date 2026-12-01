import { expect, test } from '@playwright/test';

test('la barra ocupa todo el ancho y se oscurece al dejar el inicio', async ({ page }) => {
  await page.goto('/es/');
  const header = page.locator('.site-header');
  const box = (await header.boundingBox())!;
  expect(box.x).toBe(0);
  expect(box.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 20);
  await expect(header).not.toHaveAttribute('data-scrolled', 'true');
  await page.mouse.wheel(0, 1200);
  await expect(header).toHaveAttribute('data-scrolled', 'true');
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

test('una píldora de luz se desliza hasta el enlace bajo el cursor', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en móvil los enlaces viven en el menú');
  await page.goto('/es/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  const link = nav.getByRole('link', { name: 'Equipo' });
  await link.hover();
  const left = await link.evaluate((el) => (el as HTMLElement).offsetLeft);
  await expect
    .poll(() => nav.evaluate((el) => el.style.getPropertyValue('--pill-x')))
    .toBe(`${left}px`);
  await expect(nav).toHaveAttribute('data-pill', 'on');
  await page.mouse.move(5, 600);
  await expect(nav).not.toHaveAttribute('data-pill', 'on');
});

test('el botón de cotizar de la barra lleva flecha', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en móvil el botón vive en el menú');
  await page.goto('/es/');
  const cta = page.locator('.site-header').getByRole('link', { name: 'Cotizar proyecto' });
  await expect(cta.locator('svg')).toHaveCount(1);
});

for (const width of [960, 1080, 1200, 1440]) {
  test(`a ${width} px la barra no aprieta la marca ni los botones`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'anchos de escritorio');
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/es/');
    const brand = page.locator('.site-header .brand');
    const [full, shown] = await brand.evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(shown).toBeGreaterThanOrEqual(full!);
    const actions = page.locator('.site-header .actions');
    expect(await actions.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}

test('al hacer scroll la barra es vidrio líquido: deja ver el fondo desenfocado', async ({
  page,
}) => {
  await page.goto('/es/');
  await page.evaluate(() => scrollTo(0, innerHeight * 3));
  await expect(page.locator('.site-header')).toHaveAttribute('data-scrolled', 'true');
  const glass = await page.locator('.site-header .bar').evaluate((el) => {
    const s = getComputedStyle(el, '::before');
    return { bg: s.backgroundColor, filter: s.backdropFilter || s.webkitBackdropFilter };
  });
  // Translúcido de verdad (no un negro casi opaco) y con desenfoque y saturación detrás.
  const alpha = Number(glass.bg.match(/[\d.]+(?=\))/)?.[0] ?? 1);
  expect(alpha).toBeLessThanOrEqual(0.55);
  expect(glass.filter).toMatch(/blur/);
  expect(glass.filter).toMatch(/saturate/);
});
