import { expect, test } from '@playwright/test';

const frame = (page: import('@playwright/test').Page) =>
  page.locator('.hero').evaluate((el) => {
    const s = getComputedStyle(el);
    return { scale: s.scale, radius: parseFloat(s.borderTopLeftRadius) };
  });

test('al bajar, el hero se aleja a una pantalla pequeña y dos palabras se abren a sus lados', async ({
  page,
}) => {
  await page.goto('/es/');
  expect(await frame(page)).toEqual({ scale: 'none', radius: 0 });
  const vh = page.viewportSize()!.height;
  await page.evaluate((y) => scrollBy(0, y), vh * 1.25);
  await expect.poll(async () => (await frame(page)).radius).toBeGreaterThan(8);
  const scale = Number((await frame(page)).scale);
  expect(scale).toBeLessThan(0.5);
  expect(scale).toBeGreaterThan(0.3);
  // «Hecho [hero] a medida»: cada palabra queda a un lado del hero, sin taparlo.
  const hero = (await page.locator('.hero').boundingBox())!;
  const left = page.locator('.split .left');
  const right = page.locator('.split .right');
  await expect(left).toHaveText('Hecho');
  await expect(right).toHaveText('a medida');
  await expect
    .poll(() => left.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0.6);
  const l = (await left.boundingBox())!;
  const r = (await right.boundingBox())!;
  expect(l.x + l.width).toBeLessThanOrEqual(hero.x + 1);
  expect(r.x).toBeGreaterThanOrEqual(hero.x + hero.width - 1);
  expect(l.x).toBeGreaterThanOrEqual(0);
  expect(r.x + r.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('al terminar el zoom sube un horizonte curvo con brillo', async ({ page }) => {
  await page.goto('/es/');
  const vh = page.viewportSize()!.height;
  await page.evaluate((y) => scrollBy(0, y), vh * 1.35);
  const horizon = page.locator('.horizon');
  await expect(horizon).toBeVisible();
  await expect.poll(async () => (await horizon.boundingBox())!.y).toBeLessThan(vh);
});

test('con movimiento reducido el hero no hace zoom', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  await page.evaluate(() => scrollBy(0, 500));
  await page.waitForTimeout(300);
  expect(await frame(page)).toEqual({ scale: 'none', radius: 0 });
  await context.close();
});
