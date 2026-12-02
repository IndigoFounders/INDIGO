import { expect, test } from '@playwright/test';

test('la barra flota separada de los bordes, con esquinas redondeadas', async ({ page }) => {
  await page.goto('/es/');
  const bar = page.locator('.site-header .bar');
  const box = (await bar.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(8);
  expect(box.y).toBeGreaterThanOrEqual(8);
  expect(box.width).toBeLessThanOrEqual(viewport.width - 16);
  const radius = await bar.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  expect(radius).toBeGreaterThanOrEqual(16);
  const header = page.locator('.site-header');
  await expect(header).not.toHaveAttribute('data-scrolled', 'true');
  await page.evaluate(() => scrollTo(0, 1200));
  await expect(header).toHaveAttribute('data-scrolled', 'true');
});

test('sobre una sección clara el texto de la barra pasa a oscuro', async ({ page }) => {
  await page.goto('/es/');
  const header = page.locator('.site-header');
  await page.locator('#trabajo').evaluate((el) => scrollTo(0, (el as HTMLElement).offsetTop + 200));
  await expect(header).toHaveAttribute('data-tone', 'light');
  await page
    .locator('#servicios')
    .evaluate((el) => scrollTo(0, (el as HTMLElement).offsetTop + 200));
  await expect(header).toHaveAttribute('data-tone', 'dark');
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
    return { bg: s.backgroundColor, filter: s.backdropFilter };
  });
  // Vidrio claro, casi sin tinte y con desenfoque y saturación detrás.
  const alpha = Number(glass.bg.match(/[\d.]+(?=\))/)?.[0] ?? 1);
  expect(alpha).toBeLessThanOrEqual(0.2);
  expect(glass.filter).toMatch(/saturate/);
});

test('tras la entrada, ninguna animación retenida le quita el desenfoque al vidrio', async ({
  page,
}) => {
  await page.goto('/es/');
  await page.waitForTimeout(1200);
  // Una animación de opacidad que sigue aplicada vuelve al header raíz del fondo y el
  // backdrop-filter ya no ve lo que pasa por detrás.
  const held = await page.locator('.site-header').evaluate((el) => el.getAnimations().length);
  expect(held).toBe(0);
});

test('el vidrio deforma el fondo como una lupa, sin esmerilarlo', async ({ page }) => {
  await page.goto('/es/');
  const bar = page.locator('.site-header .bar');
  await expect(page.locator('.site-header')).toHaveAttribute('data-refract', 'on');
  const filter = await bar.evaluate((el) => getComputedStyle(el, '::before').backdropFilter);
  expect(filter).toMatch(/url\(/);
  // Desenfoque mínimo: lo que se ve detrás está curvado, no borroso.
  const blur = Number(filter.match(/blur\(([\d.]+)px\)/)?.[1] ?? 0);
  expect(blur).toBeLessThanOrEqual(1);
  // La lente ocupa toda la altura de la barra, no solo un filo.
  const scale = await page
    .locator('#liquid-glass feDisplacementMap')
    .first()
    .evaluate((el) => Math.abs(Number(el.getAttribute('scale'))));
  expect(scale).toBeGreaterThanOrEqual(60);
});

test('sobre una sección clara el selector de idioma sigue a la vista', async ({ page }) => {
  await page.goto('/es/');
  const header = page.locator('.site-header');
  await page.locator('#trabajo').evaluate((el) => scrollTo(0, (el as HTMLElement).offsetTop + 200));
  await expect(header).toHaveAttribute('data-tone-r', 'light');
  // El idioma no activo era blanco sobre blanco: sobre fondo claro debe verse oscuro.
  const inactive = page.locator('.lang-switch a:not([aria-current])');
  await expect
    .poll(() =>
      inactive.evaluate((el) => {
        const [r = 255, g = 255, b = 255] = getComputedStyle(el).color.match(/\d+/g)!.map(Number);
        return (r + g + b) / 3;
      }),
    )
    .toBeLessThan(128);
});

test('el selector de idioma y el botón de cotizar son alargados y suaves, sin vidrio', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'el botón de cotizar de la barra se oculta en móvil');
  await page.goto('/es/');
  for (const selector of ['.lang-switch', '.lang-switch .knob', '.site-header .cta']) {
    const el = page.locator(selector).first();
    const { radius, height, width } = await el.evaluate((n) => ({
      radius: parseFloat(getComputedStyle(n).borderTopLeftRadius),
      ...n.getBoundingClientRect().toJSON(),
    }));
    // Ni caja (0,3 rem) ni círculo: esquinas suaves y más ancho que alto.
    expect(radius, selector).toBeGreaterThanOrEqual(6);
    expect(radius, selector).toBeLessThan(height / 2 - 2);
    expect(width, selector).toBeGreaterThan(height * 1.3);
  }
  const knobFilter = await page
    .locator('.lang-switch .knob')
    .evaluate((n) => getComputedStyle(n).backdropFilter);
  expect(knobFilter).toBe('none');
});
