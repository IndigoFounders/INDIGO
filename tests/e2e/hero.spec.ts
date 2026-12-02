import { expect, test } from '@playwright/test';

const heroName = 'Construimos lo que imaginas';

test('el hero muestra el titular y los dos caminos', async ({ page }) => {
  await page.goto('/es/');
  const hero = page.getByRole('region', { name: heroName });
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText(heroName);
  await expect(hero.getByRole('link', { name: 'Cotizar proyecto' })).toHaveAttribute(
    'href',
    '/es/cotizar',
  );
  await expect(hero.getByRole('link', { name: 'Seguir mi proyecto' })).toHaveAttribute(
    'href',
    '/es/seguimiento',
  );
  await expect(hero.getByText('Estudio de software · Bolivia')).toBeVisible();
});

test('el titular del hero va en mayúsculas condensadas', async ({ page }) => {
  await page.goto('/es/');
  const h1 = page.getByRole('heading', { level: 1 });
  const style = await h1.evaluate((el) => {
    const s = getComputedStyle(el);
    return { transform: s.textTransform, family: s.fontFamily };
  });
  expect(style.transform).toBe('uppercase');
  expect(style.family).toMatch(/Big Shoulders/);
});

test('detrás del titular, una ola de puntos se mueve', async ({ page }) => {
  await page.goto('/es/');
  const sea = page.locator('.hero canvas.sea');
  await expect(sea).toHaveAttribute('aria-hidden', 'true');
  await expect(sea).toHaveAttribute('data-state', 'running');
});

test('con movimiento reducido la ola se dibuja quieta', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  await expect(page.locator('.hero canvas.sea')).toHaveAttribute('data-state', 'still');
  await context.close();
});

test('el botón principal es blanco sobre negro, sin color de acento', async ({ page }) => {
  await page.goto('/es/');
  const button = page
    .getByRole('region', { name: heroName })
    .getByRole('link', { name: 'Cotizar proyecto' });
  const [bg, fg] = await button.evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.color];
  });
  expect(bg).toBe('rgb(255, 255, 255)');
  expect(fg).toBe('rgb(0, 0, 0)');
});

test('el hero va directo del titular a los botones, sin párrafo de bajada', async ({ page }) => {
  await page.goto('/es/');
  const hero = page.getByRole('region', { name: /Construimos lo que imaginas/i });
  await expect(hero.getByText(/Diseñamos y desarrollamos/)).toHaveCount(0);
  await expect(hero.getByRole('link', { name: /Cotizar/ })).toBeVisible();
});
