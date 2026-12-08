import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const next = (page: Page) => page.getByRole('button', { name: 'Continuar' }).click();

async function fillQuote(page: Page) {
  await page.getByRole('checkbox', { name: 'Sitio o plataforma web' }).check();
  await next(page);
  await page.getByRole('radio', { name: /Tengo una idea/ }).check();
  await next(page);
  await page
    .getByRole('textbox', { name: 'Qué quieres resolver' })
    .fill('Tomamos pedidos por WhatsApp y se nos pierden entre chats.');
  await next(page);
  await page.getByRole('radio', { name: 'En 1 a 3 meses' }).check();
  await page.getByRole('radio', { name: /Bs 7\.000 a 21\.000/ }).check();
  await next(page);
  await page.getByRole('textbox', { name: 'Nombre' }).fill('Ana Pérez');
  await page.getByRole('textbox', { name: 'Correo' }).fill('ana@empresa.bo');
  await page.getByRole('checkbox', { name: /Acepto la política de privacidad/ }).check();
  await next(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/es/cotizar');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
});

test('el botón de la home lleva al cotizador', async ({ page }) => {
  await page.goto('/es/');
  const href = await page
    .getByRole('link', { name: 'Cotizar proyecto' })
    .first()
    .getAttribute('href');
  const response = await page.goto(href!);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cotiza tu proyecto');
});

test('cotizar de punta a punta entrega un código de seguimiento', async ({ page }) => {
  await expect(page.getByText('Paso 1 de 6')).toBeVisible();
  await fillQuote(page);

  await expect(page.getByRole('heading', { name: 'Revisa y envía' })).toBeVisible();
  await expect(page.getByText('ana@empresa.bo')).toBeVisible();
  await expect(page.getByText('Sitio o plataforma web')).toBeVisible();

  await page.getByRole('button', { name: 'Enviar cotización' }).click();
  await expect(page.getByRole('heading', { name: 'Recibimos tu proyecto' })).toBeVisible();
  await expect(page.getByTestId('tracking-code')).toHaveText(/^IND-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  await expect(page.getByRole('link', { name: 'Seguir mi proyecto' }).last()).toHaveAttribute(
    'href',
    '/es/seguimiento',
  );

  // Al ir al seguimiento, el código llega ya escrito.
  const code = await page.getByTestId('tracking-code').textContent();
  await page.getByRole('link', { name: 'Seguir mi proyecto' }).last().click();
  await expect(page.getByRole('textbox', { name: 'Código de seguimiento' })).toHaveValue(code!);
});

test('no deja avanzar sin responder y dice por qué', async ({ page }) => {
  await next(page);
  await expect(page.getByText('Elige al menos una opción.')).toBeVisible();
  await expect(page.getByText('Paso 1 de 6')).toBeVisible();
});

test('se puede volver atrás y editar desde el resumen', async ({ page }) => {
  await fillQuote(page);
  await page.getByRole('button', { name: 'Editar Tus datos' }).click();
  await expect(page.getByRole('textbox', { name: 'Nombre' })).toHaveValue('Ana Pérez');
  await page.getByRole('button', { name: 'Atrás' }).click();
  await expect(page.getByText('Paso 4 de 6')).toBeVisible();
});

test('guarda el borrador en el navegador', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'App móvil' }).check();
  await next(page);
  await page.reload();
  await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
  await expect(page.getByText('Paso 2 de 6')).toBeVisible();
  await page.getByRole('button', { name: 'Atrás' }).click();
  await expect(page.getByRole('checkbox', { name: 'App móvil' })).toBeChecked();
});

test('el cotizador en inglés', async ({ page }) => {
  await page.goto('/en/cotizar');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Get a quote');
  await expect(page.getByText('Step 1 of 6')).toBeVisible();
});

test('/es/cotizar cumple WCAG A/AA, también con errores a la vista', async ({ page }) => {
  let results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations).toEqual([]);
  await next(page);
  results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations).toEqual([]);
});

test('la API rechaza datos inválidos con errores por campo', async ({ request }) => {
  const response = await request.post('/api/quotes', { data: { locale: 'es', email: 'x' } });
  expect(response.status()).toBe(400);
  const body = await response.json();
  expect(body.errors.email).toBe('quote.errors.email');
});
