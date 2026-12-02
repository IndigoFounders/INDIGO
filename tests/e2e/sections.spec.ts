import { expect, test } from '@playwright/test';

test('la home cuenta la historia completa, sección por sección', async ({ page }) => {
  await page.goto('/es/');
  for (const name of [
    'Seis disciplinas bajo un mismo techo.',
    'Ideas que ya se pueden ver.',
    'De la idea al lanzamiento.',
    'Un proceso sin cajas negras.',
    'Por qué nos eligen.',
    'Un equipo. Un estándar.',
    'Cuatro fundadores con un mismo criterio.',
    '¿Empezamos?',
  ]) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
});

test('las disciplinas se abren para ver el detalle', async ({ page }) => {
  await page.goto('/es/');
  const services = page.getByRole('region', { name: 'Seis disciplinas bajo un mismo techo.' });
  const web = services.getByRole('group').filter({ hasText: 'Desarrollo web' });
  await expect(services.getByRole('group')).toHaveCount(6);
  await expect(web.getByText('Sitios y plataformas web rápidos')).toBeHidden();
  await web.getByText('Desarrollo web', { exact: true }).click();
  await expect(web.getByText('Sitios y plataformas web rápidos')).toBeVisible();
});

test('el proceso tiene cinco etapas en orden', async ({ page }) => {
  await page.goto('/es/');
  const steps = page.getByRole('list', { name: 'Etapas del proceso' }).getByRole('listitem');
  await expect(steps).toHaveCount(5);
  await expect(steps.first()).toContainText('Descubrimiento');
  await expect(steps.last()).toContainText('Entrega');
});

test('el trabajo muestra un concepto genérico en una ventana de Safari, sin nombrar a APEX', async ({
  page,
}) => {
  for (const path of ['/es/', '/en/']) {
    await page.goto(path);
    await expect(page.locator('body')).not.toContainText(/apex/i);
  }
  await page.goto('/es/');
  const work = page.getByRole('region', { name: 'Ideas que ya se pueden ver.' });
  await expect(work.getByRole('article')).toHaveCount(1);
  const concept = work.getByRole('article');
  // Lo que no es de un cliente se marca «Concepto» y no enlaza a ningún sitio externo.
  await expect(concept.getByText('Concepto', { exact: true })).toBeVisible();
  await expect(concept.getByRole('heading', { level: 3 })).toContainText('Norte');
  await expect(concept.locator('a[target="_blank"]')).toHaveCount(0);
  // La ventana imita Safari de macOS: una sola fila, con las pestañas dentro del campo.
  const safari = concept.locator('.safari');
  await expect(safari).toBeVisible();
  await expect(safari.locator('.lights i')).toHaveCount(3);
  await expect(safari.locator('.address .tab')).toHaveCount(2);
  await expect(safari.locator('.address .tab.active')).toContainText('norte');
});

test('el final ofrece los dos caminos: cotizar o seguir el proyecto', async ({ page }) => {
  await page.goto('/en/');
  const hub = page.getByRole('region', { name: 'Shall we start?' });
  await expect(hub.getByRole('link', { name: /Start a project/ })).toHaveAttribute(
    'href',
    '/en/cotizar',
  );
  await expect(hub.getByRole('link', { name: /Track my project/ })).toHaveAttribute(
    'href',
    '/en/seguimiento',
  );
});

test('el menú lleva a cada sección', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/es/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  for (const [name, hash] of [
    ['Servicios', '#servicios'],
    ['Propósito', '#proposito'],
    ['Trabajo', '#trabajo'],
    ['Proceso', '#proceso'],
    ['Equipo', '#equipo'],
  ] as const) {
    await expect(nav.getByRole('link', { name })).toHaveAttribute('href', `/es/${hash}`);
    await expect(page.locator(hash)).toHaveCount(1);
  }
});

test('las secciones sin etiqueta no muestran un punto naranja huérfano', async ({ page }) => {
  await page.goto('/es/');
  for (const id of ['#servicios', '#trabajo', '#equipo']) {
    await expect(page.locator(`${id} .head .eyebrow`), id).toHaveCount(0);
  }
  // La que sí la tiene la sigue mostrando.
  await expect(page.locator('.standard .head .eyebrow')).toHaveCount(1);
});

test('la home ya no muestra maquetas de celular ni de panel', async ({ page }) => {
  await page.goto('/es/');
  await expect(page.locator('main .phone')).toHaveCount(0);
  await expect(page.locator('main .device')).toHaveCount(0);
});

test('las disciplinas son una lista a todo el ancho, sin números de adorno', async ({ page }) => {
  await page.goto('/es/');
  const services = page.getByRole('region', { name: 'Seis disciplinas bajo un mismo techo.' });
  const groups = services.getByRole('group');
  const widths = await groups.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().width),
  );
  const list = await groups.first().evaluate((el) => el.parentElement!.clientWidth);
  for (const w of widths) expect(w).toBeGreaterThan(list * 0.98);
  await expect(groups.filter({ hasText: /\b0[1-6]\b/ })).toHaveCount(0);
});

test('el sitio habla de Bolivia, no de La Paz, y el crecimiento parte de Bolivia', async ({
  page,
}) => {
  for (const path of ['/es/', '/en/']) {
    await page.goto(path);
    await expect(page.locator('body')).not.toContainText('La Paz');
  }
  await page.goto('/es/');
  const stops = page.locator('.route li');
  await expect(stops.first()).toContainText('Bolivia');
  await expect(stops).toHaveCount(4);
});

test('lo que construimos se agrupa en tres frentes, cada uno con una muestra de interfaz', async ({
  page,
}) => {
  await page.goto('/es/');
  const region = page.getByRole('region', { name: 'De la idea al lanzamiento.' });
  const groups = region.getByRole('article');
  await expect(groups).toHaveCount(3);
  for (const [i, name] of ['Web', 'Sistemas', 'Apps e IA'].entries()) {
    await expect(groups.nth(i).getByRole('heading', { level: 3 })).toHaveText(name);
    // Cada frente lleva una muestra de interfaz, decorativa para lectores de pantalla.
    await expect(groups.nth(i).locator('.sample[aria-hidden="true"]')).toBeVisible();
  }
  // Los nueve tipos de producto siguen ahí, a escala de lectura y sin letras que se encienden.
  const items = region.getByRole('listitem');
  await expect(items).toHaveCount(9);
  await expect(items.first()).toHaveText('Landing pages');
  const size = await items.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeLessThanOrEqual(20);
  await expect(region.locator('[data-light]')).toHaveCount(0);
});

test('el concepto del trabajo se ve como una página real, con fotos y sus créditos', async ({
  page,
}) => {
  await page.goto('/es/');
  const safari = page.locator('#trabajo .safari');
  await safari.scrollIntoViewIfNeeded();
  const photos = safari.locator('.viewport img');
  expect(await photos.count()).toBeGreaterThanOrEqual(5);
  // Todas cargan de verdad (nada de marcos vacíos).
  for (const img of await photos.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0);
  }
  // Las fotos son de Wikimedia Commons con licencia libre: se nombra a sus autores.
  await expect(safari.locator('.credits')).toContainText('Wikimedia Commons');
});
