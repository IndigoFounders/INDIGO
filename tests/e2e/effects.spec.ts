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

test('el stack muestra el ícono real de cada herramienta', async ({ page }) => {
  await page.goto('/es/');
  const chip = page.locator('.stack .chip', { hasText: 'Supabase' });
  const icon = chip.locator('img');
  await expect(icon).toHaveAttribute('src', '/tech/supabase.svg');
  await expect(icon).toHaveAttribute('alt', '');
  await chip.scrollIntoViewIfNeeded();
  expect(await icon.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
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
