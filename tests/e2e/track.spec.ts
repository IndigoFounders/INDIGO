import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const demo = 'IND-7Q4K-2M9X';

async function open(page: Page, locale = 'es') {
  await page.goto(`/${locale}/seguimiento`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
}

test('el enlace «Seguir mi proyecto» de la home lleva al seguimiento', async ({ page }) => {
  await page.goto('/es/');
  const href = await page
    .getByRole('link', { name: 'Seguir mi proyecto' })
    .first()
    .getAttribute('href');
  expect((await page.goto(href!))?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sigue tu proyecto');
});

test('con un código válido se ven fases, avance, novedades, entregables y contacto', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('textbox', { name: 'Código de seguimiento' }).fill('ind 7q4k 2m9x');
  await page.getByRole('button', { name: 'Ver mi proyecto' }).click();

  await expect(page.getByRole('heading', { name: 'Norte Viajes' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Avance' })).toHaveAttribute(
    'aria-valuenow',
    '52',
  );
  const timeline = page.getByRole('list', { name: 'Fases' });
  await expect(timeline.getByRole('listitem')).toHaveCount(7);
  await expect(timeline.locator('[aria-current="step"]')).toContainText('Desarrollo');
  await expect(
    page.getByText('Terminamos el calendario de salidas', { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Prototipo navegable v2/ })).toBeVisible();
  await expect(page.getByText('Camilo Zuleta')).toBeVisible();
});

test('un código inexistente muestra un error claro', async ({ page }) => {
  await open(page);
  await page.getByRole('textbox', { name: 'Código de seguimiento' }).fill('IND-0000-0000');
  await page.getByRole('button', { name: 'Ver mi proyecto' }).click();
  await expect(page.getByRole('alert')).toContainText('No encontramos un proyecto con ese código');
});

test('un código con forma inválida se avisa sin salir de la página', async ({ page }) => {
  await open(page);
  await page.getByRole('textbox', { name: 'Código de seguimiento' }).fill('hola');
  await page.getByRole('button', { name: 'Ver mi proyecto' }).click();
  await expect(page.getByRole('alert')).toContainText('IND-XXXX-XXXX');
});

test('recordar el código abre el proyecto al volver, y se puede olvidar', async ({ page }) => {
  await open(page);
  await page.getByRole('textbox', { name: 'Código de seguimiento' }).fill(demo);
  await page.getByRole('checkbox', { name: 'Recordar en este dispositivo' }).check();
  await page.getByRole('button', { name: 'Ver mi proyecto' }).click();
  await expect(page.getByRole('heading', { name: 'Norte Viajes' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Norte Viajes' })).toBeVisible();

  await page.getByRole('button', { name: 'Usar otro código' }).click();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Código de seguimiento' })).toHaveValue('');
});

test('lo que se cotiza se puede seguir al instante', async ({ page, request }) => {
  const response = await request.post('/api/quotes', {
    data: {
      locale: 'es',
      projectTypes: ['web'],
      stage: 'idea',
      problem: 'Queremos vender en línea en todo el país.',
      timeline: 'asap',
      budget: 'b1',
      name: 'Luis Mamani',
      email: 'luis@example.com',
      company: '',
      phone: '',
      privacy: true,
    },
  });
  const { code } = await response.json();
  await open(page);
  await page.getByRole('textbox', { name: 'Código de seguimiento' }).fill(code);
  await page.getByRole('button', { name: 'Ver mi proyecto' }).click();
  await expect(page.getByRole('heading', { name: 'Luis Mamani' })).toBeVisible();
  const current = page.getByRole('list', { name: 'Fases' }).locator('[aria-current="step"]');
  await expect(current).toContainText('Cotización recibida');
});

test('el seguimiento en inglés', async ({ page }) => {
  await open(page, 'en');
  await page.getByRole('textbox', { name: 'Tracking code' }).fill(demo);
  await page.getByRole('button', { name: 'See my project' }).click();
  await expect(
    page.getByRole('list', { name: 'Stages' }).locator('[aria-current="step"]'),
  ).toContainText('Development');
});

test('/es/seguimiento cumple WCAG A/AA, antes y después de entrar', async ({ page }) => {
  await open(page);
  let results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations).toEqual([]);
  await page.getByRole('textbox', { name: 'Código de seguimiento' }).fill(demo);
  await page.getByRole('button', { name: 'Ver mi proyecto' }).click();
  await expect(page.getByRole('heading', { name: 'Norte Viajes' })).toBeVisible();
  results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations).toEqual([]);
});

test('la API no acepta el código por URL ni devuelve rutas internas', async ({ request }) => {
  expect((await request.get(`/api/track?code=${demo}`)).status()).not.toBe(200);
  const response = await request.post('/api/track', { data: { code: demo, locale: 'es' } });
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).not.toContain('storage_path');
  expect(body).not.toContain('code_hash');
});
