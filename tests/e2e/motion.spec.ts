import { expect, test, type Page } from '@playwright/test';

// Opacidad efectiva de un elemento: el producto de la suya y la de sus ancestros.
const effectiveOpacity = (page: Page, selector: string) =>
  page.$$eval(selector, (els) =>
    els.map((el) => {
      let o = 1;
      for (let n: Element | null = el; n; n = n.parentElement)
        o *= Number(getComputedStyle(n).opacity);
      return o;
    }),
  );

test('el hero entra una sola vez al cargar y queda quieto', async ({ page }) => {
  await page.goto('/es/');
  const items = page.locator('.hero [data-enter]');
  expect(await items.count()).toBeGreaterThanOrEqual(4);
  // Espera a que terminen las animaciones de entrada del hero.
  await page.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll('.hero [data-enter]')].flatMap((el) =>
        el.getAnimations().map((a) => a.finished),
      ),
    ),
  );
  for (const o of await effectiveOpacity(page, '.hero [data-enter]')) expect(o).toBe(1);
});

test('con movimiento reducido el hero ya está a la vista', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  for (const o of await effectiveOpacity(page, '.hero [data-enter]')) expect(o).toBe(1);
  await context.close();
});

test('ninguna sección espera al scroll para mostrarse', async ({ page }) => {
  await page.goto('/es/');
  await page.waitForTimeout(300);
  const opacities = await effectiveOpacity(page, 'main h2');
  expect(opacities.length).toBeGreaterThan(5);
  for (const o of opacities) expect(o).toBe(1);
});

test('la tarjeta de cotizar sigue al cursor con un foco de luz (solo con mouse)', async ({
  page,
  hasTouch,
}) => {
  await page.goto('/es/');
  const card = page
    .getByRole('region', { name: '¿Empezamos?' })
    .getByRole('link', { name: /Crear un proyecto/ });
  await card.scrollIntoViewIfNeeded();
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 30);
  const x = () => card.evaluate((el) => el.style.getPropertyValue('--x'));
  // En pantallas táctiles no hay hover: el foco no se activa.
  if (hasTouch) expect(await x()).toBe('');
  else await expect.poll(x).toBe('40px');
});

test('el texto seleccionado se invierte a blanco sobre negro', async ({ page }) => {
  await page.goto('/es/');
  const bg = await page
    .locator('main p')
    .first()
    .evaluate((el) => getComputedStyle(el, '::selection').backgroundColor);
  expect(bg).toBe('rgb(255, 255, 255)');
});

test('la selección se ve también sobre las superficies blancas', async ({ page }) => {
  await page.goto('/es/');
  for (const selector of ['.on-accent strong', '.path.primary .text']) {
    const bg = await page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el, '::selection').backgroundColor);
    expect(bg, selector).toBe('rgb(0, 0, 0)');
  }
});

test('con movimiento reducido, hover y pulsación no desplazan ni escalan', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  for (const selector of ['.nudge', '.site-header .cta', '.link-draw', '.services .quote']) {
    const property = await page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).transitionProperty);
    expect(property, selector).not.toMatch(/translate|scale|transform|background-size/);
  }
  await context.close();
});

test('con teclado, la tarjeta del cierre muestra el mismo estado que al pasar el cursor', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'el foco con teclado se prueba en escritorio');
  await page.goto('/es/');
  const card = page.locator('.path.primary').first();
  const before = await card.locator('.go').evaluate((el) => getComputedStyle(el).backgroundColor);
  await card.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect
    .poll(() => card.locator('.go').evaluate((el) => getComputedStyle(el).backgroundColor))
    .not.toBe(before);
});

test('con movimiento reducido no corre ninguna animación en toda la página', async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  await page.mouse.wheel(0, 20000);
  await page.waitForTimeout(600);
  const running = await page.evaluate(() =>
    document
      .getAnimations()
      // Las transiciones de color y opacidad están permitidas; las animaciones no.
      .filter((a) => a.playState === 'running' && !(a instanceof CSSTransition))
      .map((a) => (a as CSSAnimation).animationName ?? 'js'),
  );
  expect(running).toEqual([]);
  await context.close();
});

test('el anillo de foco dentro de un acordeón abierto no se recorta', async ({ page }) => {
  await page.goto('/es/');
  const margin = await page
    .locator('#servicios details')
    .first()
    .evaluate(
      (el) => parseFloat(getComputedStyle(el, '::details-content').overflowClipMargin) || 0,
    );
  // El anillo global es de 2 px con 3 px de separación.
  expect(margin).toBeGreaterThanOrEqual(5);
});
