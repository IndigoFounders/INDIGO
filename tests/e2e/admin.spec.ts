import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// En desarrollo el enlace mágico se muestra en pantalla y el admin de prueba es admin@indigo.test.
async function signIn(page: Page, locale = 'es') {
  await page.goto(`/${locale}/admin/ingresar`);
  await page
    .getByRole('textbox', { name: locale === 'es' ? 'Correo' : 'Email' })
    .fill('admin@indigo.test');
  await page.getByRole('button', { name: locale === 'es' ? 'Enviar enlace' : 'Send link' }).click();
  await page.getByRole('link', { name: /desarrollo|development/ }).click();
}

async function newQuote(page: Page, name: string) {
  const response = await page.request.post('/api/quotes', {
    data: {
      locale: 'es',
      projectTypes: ['system'],
      stage: 'existing',
      problem: 'Llevamos el inventario en hojas de cálculo y no cuadra.',
      timeline: 'quarter',
      budget: 'b3',
      name,
      email: `${name.split(' ')[0]!.toLowerCase()}@example.com`,
      company: '',
      phone: '',
      privacy: true,
    },
  });
  return (await response.json()).code as string;
}

test('sin sesión, el panel manda a ingresar', async ({ page }) => {
  await page.goto('/es/admin/cotizaciones');
  await expect(page).toHaveURL(/\/es\/admin\/ingresar$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ingresar al panel');
});

test('un correo sin acceso no recibe enlace y el mensaje no lo delata', async ({ page }) => {
  await page.goto('/es/admin/ingresar');
  await page.getByRole('textbox', { name: 'Correo' }).fill('intruso@example.com');
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByText('Si tu correo tiene acceso')).toBeVisible();
  await expect(page.getByRole('link', { name: /desarrollo/ })).toHaveCount(0);
});

test('una cotización nueva llega a la bandeja y se puede revisar', async ({ page }) => {
  const name = `Rosa Quispe ${Date.now()}`;
  await newQuote(page, name);
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cotizaciones');
  await page.getByRole('link', { name: `Abrir la cotización de ${name}` }).click();
  await expect(page.getByText('Llevamos el inventario en hojas de cálculo')).toBeVisible();

  await page.getByRole('combobox', { name: 'Estado' }).selectOption('reviewing');
  await page.getByRole('textbox', { name: 'Notas internas' }).fill('Llamar el lunes');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await expect(page.getByRole('textbox', { name: 'Notas internas' })).toHaveValue(
    'Llamar el lunes',
  );

  await page.getByRole('link', { name: 'Volver a cotizaciones' }).click();
  await page.getByRole('link', { name: 'En revisión' }).click();
  await expect(page.getByRole('link', { name: `Abrir la cotización de ${name}` })).toBeVisible();
  await page.getByRole('link', { name: 'Descartada' }).click();
  await expect(page.getByRole('link', { name: `Abrir la cotización de ${name}` })).toHaveCount(0);
});

test('lo que el admin publica en el proyecto lo ve el cliente con su código', async ({
  page,
  browser,
}) => {
  const name = `Jorge Choque ${Date.now()}`;
  const code = await newQuote(page, name);
  await signIn(page);
  await page.getByRole('link', { name: `Abrir la cotización de ${name}` }).click();
  await page.getByRole('link', { name: 'Abrir el proyecto' }).click();

  await page.getByRole('combobox', { name: 'Fase actual' }).selectOption('design');
  await page.getByRole('spinbutton', { name: 'Avance (%)' }).fill('30');
  await page.getByRole('combobox', { name: 'Contacto' }).selectOption({ label: 'Daniel Lopez' });
  await page.getByRole('button', { name: 'Guardar' }).first().click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');

  await page
    .getByRole('textbox', { name: 'Texto en español' })
    .fill('Empezamos con el diseño de pantallas.');
  await page.getByRole('button', { name: 'Publicar novedad' }).click();
  await page.getByRole('textbox', { name: 'Título del enlace' }).fill('Figma');
  await page
    .getByRole('textbox', { name: 'Dirección (https://…)' })
    .fill('https://figma.com/file/x');
  await page.getByRole('button', { name: 'Agregar enlace' }).click();
  await page.getByRole('textbox', { name: 'Título del archivo' }).fill('Contrato');
  await page.getByLabel('Archivo (máximo 50 MB)').setInputFiles({
    name: 'contrato.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4'),
  });
  await page.getByRole('button', { name: 'Subir archivo' }).click();
  await expect(page.getByText('Contrato')).toBeVisible();

  const client = await (await browser.newContext()).newPage();
  await client.goto('/es/seguimiento');
  await expect(client.locator('astro-island[ssr]')).toHaveCount(0);
  await client.getByRole('textbox', { name: 'Código de seguimiento' }).fill(code);
  await client.getByRole('button', { name: 'Ver mi proyecto' }).click();
  await expect(
    client.getByRole('list', { name: 'Fases' }).locator('[aria-current="step"]'),
  ).toContainText('Diseño');
  await expect(client.getByRole('progressbar', { name: 'Avance' })).toHaveAttribute(
    'aria-valuenow',
    '30',
  );
  await expect(client.getByText('Empezamos con el diseño de pantallas.')).toBeVisible();
  await expect(client.getByRole('link', { name: /Figma/ })).toBeVisible();
  await expect(client.getByRole('link', { name: /Contrato/ })).toBeVisible();
  await expect(client.getByText('Daniel Lopez')).toBeVisible();
});

test('regenerar el código deja sin efecto el anterior', async ({ page }) => {
  const name = `Lucia Flores ${Date.now()}`;
  const oldCode = await newQuote(page, name);
  await signIn(page);
  await page.getByRole('link', { name: `Abrir la cotización de ${name}` }).click();
  await page.getByRole('link', { name: 'Abrir el proyecto' }).click();
  await page.getByRole('button', { name: 'Generar código nuevo y enviarlo' }).click();
  const message = await page.getByRole('status').textContent();
  const newCode = /IND-[0-9A-Z]{4}-[0-9A-Z]{4}/.exec(message ?? '')![0];
  expect(newCode).not.toBe(oldCode);

  for (const [code, status] of [
    [oldCode, 404],
    [newCode, 200],
  ] as const) {
    const response = await page.request.post('/api/track', { data: { code, locale: 'es' } });
    expect(response.status()).toBe(status);
  }
});

test('el equipo se puede editar', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Equipo' }).click();
  const add = page.getByRole('form', { name: 'Agregar persona' });
  await add.getByRole('textbox', { name: 'Nombre' }).fill('Valeria Rojas');
  await add.getByRole('textbox', { name: 'Rol en español' }).fill('Diseño UX');
  await add.getByRole('textbox', { name: 'Rol en inglés' }).fill('UX design');
  await add.getByRole('button', { name: 'Agregar persona' }).click();
  await expect(page.getByRole('form', { name: 'Editar a Valeria Rojas' })).toBeVisible();
  await page
    .getByRole('form', { name: 'Editar a Valeria Rojas' })
    .getByRole('button', { name: 'Eliminar' })
    .click();
  await expect(page.getByRole('form', { name: 'Editar a Valeria Rojas' })).toHaveCount(0);
});

test('salir cierra la sesión', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Salir' }).click();
  await page.goto('/es/admin/proyectos');
  await expect(page).toHaveURL(/ingresar$/);
});

test('el panel cumple WCAG A/AA', async ({ page }) => {
  await signIn(page);
  for (const path of [
    '/es/admin/cotizaciones',
    '/es/admin/proyectos/project-demo',
    '/es/admin/equipo',
  ]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations, path).toEqual([]);
  }
});

test('el panel no se indexa', async ({ page }) => {
  await page.goto('/es/admin/ingresar');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});
