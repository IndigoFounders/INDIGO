import { expect, test } from '@playwright/test';

test.describe('menú móvil', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  // El botón es una isla de Svelte: espera a que hidrate antes de tocarlo.
  test.beforeEach(async ({ page }) => {
    await page.goto('/es/');
    await page.waitForSelector('.menu astro-island:not([ssr])');
  });

  test('se abre, lleva a una sección y se cierra', async ({ page }) => {
    const toggle = page.getByRole('button', { name: /(Abrir|Cerrar) menú/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const menu = page.getByRole('navigation', { name: 'Menú' });
    await expect(menu.getByRole('link', { name: 'Proceso' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Cotizar proyecto' })).toBeVisible();
    await menu.getByRole('link', { name: 'Proceso' }).click();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#proceso$/);
  });

  test('Escape cierra el menú', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Menú' })).toBeHidden();
  });
});

test('cada disciplina explica qué incluye y lleva a cotizar ese servicio', async ({ page }) => {
  await page.goto('/es/');
  const web = page
    .getByRole('region', { name: 'Seis disciplinas bajo un mismo techo.' })
    .getByRole('group')
    .filter({ hasText: 'Desarrollo web' });
  await expect(web.getByText('Sitios, tiendas y plataformas')).toBeVisible();
  await web.getByText('Desarrollo web', { exact: true }).click();
  await expect(web.getByRole('list', { name: 'Qué incluye' }).getByRole('listitem')).toHaveCount(4);
  await expect(web.getByRole('link', { name: 'Cotizar Desarrollo web' })).toHaveAttribute(
    'href',
    '/es/cotizar?servicio=web',
  );
});

test('el propósito presenta misión y visión', async ({ page }) => {
  await page.goto('/es/');
  const purpose = page.getByRole('region', { name: 'Software que responde a una necesidad real.' });
  await expect(purpose.getByRole('heading', { name: 'Misión' })).toBeVisible();
  await expect(purpose.getByRole('heading', { name: 'Visión' })).toBeVisible();
});

test('cada etapa del proceso dice qué se entrega', async ({ page }) => {
  await page.goto('/es/');
  const steps = page.getByRole('list', { name: 'Etapas del proceso' }).getByRole('listitem');
  for (let i = 0; i < 5; i++) await expect(steps.nth(i)).toContainText('Entregable');
  await expect(steps.first()).toContainText('Brief y alcance definido');
});

test('el estándar se explica con compromisos verificables', async ({ page }) => {
  await page.goto('/es/');
  const commitments = page
    .getByRole('region', { name: 'Un equipo. Un estándar.' })
    .getByRole('list', { name: 'Nuestros compromisos' })
    .getByRole('listitem');
  await expect(commitments).toHaveCount(3);
  await expect(commitments.first()).toContainText('Probado');
});

test('cada fundador muestra su enfoque', async ({ page }) => {
  await page.goto('/es/');
  const team = page.getByRole('region', { name: 'Cuatro fundadores con un mismo criterio.' });
  await expect(
    team.getByText('Arquitectura, infraestructura y supervisión técnica.'),
  ).toBeVisible();
  await expect(
    team.getByText('Quienes lideran INDIGO y acompañan cada proyecto de principio a fin.'),
  ).toBeVisible();
});

test('las preguntas frecuentes se responden al abrirlas', async ({ page }) => {
  await page.goto('/en/');
  const faq = page.getByRole('region', { name: 'Frequently asked questions.' });
  await expect(faq.getByRole('group')).toHaveCount(5);
  const cost = faq.getByRole('group').filter({ hasText: 'How much does a project cost?' });
  await expect(cost.getByText('It depends on the scope')).toBeHidden();
  await cost.getByText('How much does a project cost?').click();
  await expect(cost.getByText('It depends on the scope')).toBeVisible();
});
