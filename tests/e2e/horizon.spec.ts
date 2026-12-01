import { expect, test } from '@playwright/test';

test('entre las secciones oscuras y las claras sube un horizonte curvo con brillo', async ({
  page,
}) => {
  await page.goto('/es/');
  const stage = page.locator('.rise');
  await expect(stage).toHaveCount(1);
  // Va justo antes de «Trabajo», la primera sección clara.
  const next = await stage.evaluate((el) => {
    let n = el.nextElementSibling;
    while (n && n.tagName !== 'SECTION') n = n.nextElementSibling;
    return n?.id;
  });
  expect(next).toBe('trabajo');
  const earth = stage.locator('.earth');
  await stage.evaluate((el) => scrollTo(0, (el as HTMLElement).offsetTop));
  const top0 = (await earth.boundingBox())!.y;
  const vh = page.viewportSize()!.height;
  await page.evaluate((y) => scrollBy(0, y), vh * 0.6);
  await expect.poll(async () => (await earth.boundingBox())!.y).toBeLessThan(top0 - vh * 0.2);
  // Al final el suelo claro llena la pantalla y aparece el texto.
  await page.evaluate((y) => scrollBy(0, y), vh * 0.55);
  await expect(stage.getByText('Del boceto')).toBeVisible();
});

test('con movimiento reducido el horizonte no se muestra', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/es/');
  await expect(page.locator('.rise .earth')).toBeHidden();
  await context.close();
});
