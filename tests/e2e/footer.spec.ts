import { expect, test } from '@playwright/test';

test('el pie muestra marca, redes, enlaces y firma', async ({ page }) => {
  await page.goto('/es/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByText('Software con propósito.', { exact: false })).toBeVisible();

  const instagram = footer.getByRole('link', {
    name: 'INDIGO en Instagram (se abre en una pestaña nueva)',
  });
  await expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/indigo_dev_bo/');
  await expect(instagram).toHaveAttribute('rel', /noopener/);

  const nav = footer.getByRole('navigation', { name: 'Pie de página' });
  await expect(nav.getByRole('link', { name: 'Servicios' })).toHaveAttribute(
    'href',
    '/es/#servicios',
  );
  await expect(
    footer.getByText('Diseñado y desarrollado por INDIGO en La Paz, Bolivia.'),
  ).toBeVisible();
});

test('el nombre gigante es decorativo y queda recortado por el borde', async ({ page }) => {
  await page.goto('/en/');
  const giant = page.locator('.footer-wordmark');
  await expect(giant).toHaveAttribute('aria-hidden', 'true');
  await expect(
    page.getByRole('contentinfo').getByText('Designed and built by INDIGO in La Paz, Bolivia.'),
  ).toBeVisible();

  const [box, footer] = await Promise.all([
    giant.boundingBox(),
    page.getByRole('contentinfo').boundingBox(),
  ]);
  // Parte de las letras queda por debajo del pie.
  expect(box!.y + box!.height).toBeGreaterThan(footer!.y + footer!.height);
});

test('el brillo del nombre no se anima con movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/');
  await page.locator('.footer-wordmark').scrollIntoViewIfNeeded();
  const name = await page
    .locator('.footer-shine span')
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe('none');
});

test('el pie ofrece los dos caminos: cotizar y seguir el proyecto', async ({ page }) => {
  await page.goto('/es/');
  const nav = page.getByRole('contentinfo').getByRole('navigation', { name: 'Pie de página' });
  await expect(nav.getByRole('link', { name: 'Cotizar proyecto' })).toHaveAttribute(
    'href',
    '/es/cotizar',
  );
  await expect(nav.getByRole('link', { name: 'Seguir mi proyecto' })).toHaveAttribute(
    'href',
    '/es/seguimiento',
  );
});

test('el brillo se enciende cuando el nombre entra en pantalla', async ({ page }) => {
  await page.goto('/es/');
  const giant = page.locator('.footer-wordmark');
  await expect(giant).not.toHaveClass(/is-shining/);
  await giant.scrollIntoViewIfNeeded();
  await expect(giant).toHaveClass(/is-shining/);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(giant).not.toHaveClass(/is-shining/);
});
