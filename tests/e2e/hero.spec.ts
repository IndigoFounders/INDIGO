import { expect, test } from '@playwright/test';

test('el hero muestra el titular y los dos caminos', async ({ page }) => {
  await page.goto('/es/');
  const hero = page.getByRole('region', { name: 'Software con propósito.' });
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Software con propósito.');
  await expect(hero.getByRole('link', { name: 'Cotizar proyecto' })).toHaveAttribute(
    'href',
    '/es/cotizar',
  );
  await expect(hero.getByRole('link', { name: 'Seguir mi proyecto' })).toHaveAttribute(
    'href',
    '/es/seguimiento',
  );
  await expect(hero.getByText('Estudio de software · La Paz, Bolivia')).toBeVisible();
});

test('el protagonista es el logo de INDIGO en cristal líquido', async ({ page }) => {
  await page.goto('/es/');
  const hero = page.getByRole('region', { name: 'Software con propósito.' });
  await expect(hero.getByRole('img', { name: 'Logo de INDIGO en cristal líquido' })).toBeVisible();
});

test('el campo de partículas se anima cuando hay WebGL', async ({ page }) => {
  await page.goto('/es/');
  const scene = page.locator('.scene');
  await expect(scene).toHaveAttribute('data-mode', 'animated');
  await expect(scene).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
});

test('con movimiento reducido la escena se dibuja quieta', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  const scene = page.locator('.scene');
  await expect(scene).toHaveAttribute('data-mode', 'still');
  await expect(scene).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
  await context.close();
});

test('sin WebGL queda el logo plano y la ola de puntos', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (type.startsWith('webgl')) return null;
      return original.apply(this, [type, ...rest] as never);
    } as typeof original;
  });
  await page.goto('/es/');
  const scene = page.locator('.scene');
  await expect(scene).toHaveAttribute('data-mode', 'poster');
  await expect(scene.getByRole('img', { name: 'Logo de INDIGO en cristal líquido' })).toBeVisible();
  await expect(scene.locator('canvas.glass')).toBeHidden();
});

test('el botón principal usa el naranja señal de la marca', async ({ page }) => {
  await page.goto('/es/');
  const colors = await page
    .getByRole('region', { name: 'Software con propósito.' })
    .getByRole('link', { name: 'Cotizar proyecto' })
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  // Naranja señal #FF5A1F.
  expect(colors).toBe('rgb(255, 90, 31)');
});
