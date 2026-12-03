import { expect, test } from '@playwright/test';

test('un campo de partículas 3D acompaña toda la página como fondo decorativo', async ({
  page,
}) => {
  await page.goto('/es/');
  const field = page.locator('canvas.ambient');
  await expect(field).toHaveAttribute('aria-hidden', 'true');
  await expect(field).toHaveCSS('position', 'fixed');
  await expect(field).toHaveCSS('pointer-events', 'none');
  await expect(field).toHaveAttribute('data-state', 'running');
});

test('con movimiento reducido el campo de partículas queda quieto', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  await expect(page.locator('canvas.ambient')).toHaveAttribute('data-state', 'still');
  await context.close();
});

test('las cifras cuentan hasta su valor real al entrar en pantalla', async ({ page }) => {
  await page.goto('/es/');
  const stats = page.getByRole('definition').filter({ hasText: /^\d+$/ });
  await stats.first().scrollIntoViewIfNeeded();
  await expect(stats).toHaveText(['06', '05', '01']);
});

test('el stack es un carrusel de íconos reales que incluye los frameworks', async ({ page }) => {
  await page.goto('/es/');
  const list = page.getByRole('list', { name: 'Con qué lo construimos' });
  for (const name of ['Svelte', 'Astro', 'Next.js', 'Vue', 'Supabase', 'Jenkins']) {
    await expect(
      list.getByRole('listitem').filter({ hasText: new RegExp(`^${name}$`) }),
    ).toHaveCount(1);
  }
  const icon = list
    .getByRole('listitem')
    .filter({ hasText: /^Supabase$/ })
    .locator('img');
  await expect(icon).toHaveAttribute('src', '/tech/supabase.svg');
  await expect(icon).toHaveAttribute('alt', '');
  await page.locator('.stack').scrollIntoViewIfNeeded();
  await expect
    .poll(() => icon.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
    .toBeGreaterThan(0);
});

test('las filas del carrusel se desplazan en sentidos opuestos', async ({ page }) => {
  await page.goto('/es/');
  const rows = page.locator('.marquee .track');
  await expect(rows).toHaveCount(2);
  const names = await rows.evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).animationName),
  );
  expect(names[0]).not.toBe('none');
  expect(names[1]).not.toBe('none');
  const dirs = await rows.evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).animationDirection),
  );
  expect(dirs[0]).not.toBe(dirs[1]);
});

test('los íconos del stack van en gris y toman su color bajo el puntero', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'sin hover en pantallas táctiles');
  await page.goto('/es/');
  // La fila se detiene bajo el puntero; entonces se apunta a un ícono que esté a la vista.
  const row = page.locator('.marquee .row').nth(1);
  await row.scrollIntoViewIfNeeded();
  await row.hover();
  const copies = row.locator('.tool');
  const width = page.viewportSize()!.width;
  let item = copies.first();
  for (const copy of await copies.all()) {
    const box = await copy.boundingBox();
    if (box && box.x > 200 && box.x + box.width < width - 200) {
      item = copy;
      break;
    }
  }
  const filter = () => item.locator('img').evaluate((el) => getComputedStyle(el).filter);
  expect(await filter()).toContain('grayscale(1)');
  await item.hover();
  await expect.poll(filter).toBe('none');
});

test('las tarjetas del equipo y del propósito siguen al cursor con un foco de luz', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'sin hover en pantallas táctiles');
  await page.goto('/es/');
  for (const card of [
    page.locator('#equipo li').first(),
    page.locator('#proposito article').first(),
  ]) {
    await card.scrollIntoViewIfNeeded();
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + 30, box.y + 20);
    await expect.poll(() => card.evaluate((el) => el.style.getPropertyValue('--x'))).toBe('30px');
  }
});

test('las etapas del proceso se encienden a medida que la línea las alcanza', async ({ page }) => {
  await page.goto('/es/');
  const steps = page.getByRole('list', { name: 'Etapas del proceso' }).getByRole('listitem');
  await steps.first().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 1200);
  await expect(steps.first()).toHaveAttribute('data-lit', 'true');
});

test('la línea del proceso y las etapas encendidas van en índigo', async ({ page }) => {
  await page.goto('/es/');
  const list = page.getByRole('list', { name: 'Etapas del proceso' });
  const steps = list.getByRole('listitem');
  await steps.first().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 1200);
  await expect(steps.first()).toHaveAttribute('data-lit', 'true');
  const indigoLight = 'rgb(134, 155, 255)';
  const line = await list.evaluate((el) => getComputedStyle(el, '::after').backgroundColor);
  expect(line).toBe(indigoLight);
  const node = steps.first().locator('.node');
  await expect(node).toHaveCSS('background-color', indigoLight);
  await expect(steps.first().locator('.num')).toHaveCSS('color', indigoLight);
});

test('la línea del proceso empieza en la etapa 1 y no se adelanta a lo que se lee', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'en escritorio la fila entera cabe en pantalla');
  await page.goto('/es/');
  const list = page.getByRole('list', { name: 'Etapas del proceso' });
  const steps = list.getByRole('listitem');
  // La primera etapa llega a la mitad de la pantalla: ella se enciende, la cuarta todavía no.
  await steps.first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    scrollBy(0, r.top - innerHeight * 0.5);
  });
  await expect(steps.first()).toHaveAttribute('data-lit', 'true');
  await expect(steps.nth(3)).toHaveAttribute('data-lit', 'false');
  const fill = () => list.evaluate((el) => Number(el.style.getPropertyValue('--p')));
  await expect.poll(fill).toBeLessThan(0.25);
});

test('en «Por qué nos eligen» el logo armado gira en 3D hasta quedar de frente con el scroll', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'las figuras laterales solo se ven en escritorio');
  await page.goto('/es/');
  const logo = page.locator('.why .after');
  const progress = () => logo.evaluate((el) => Number(el.style.getPropertyValue('--p') || 'NaN'));
  await page.getByRole('heading', { name: 'Ideas que ya se pueden ver.' }).scrollIntoViewIfNeeded();
  const early = await progress();
  await page.getByRole('heading', { name: 'Por qué nos eligen.' }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect.poll(progress).toBeGreaterThan(early);
  expect(early).toBeLessThan(1);
});
