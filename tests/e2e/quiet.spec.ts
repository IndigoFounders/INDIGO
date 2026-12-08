import { expect, test } from '@playwright/test';

// La home se lee al pasar: cada sección dice una idea y la apoya con lo mínimo. Se cuentan las
// palabras visibles, sin las muestras de interfaz decorativas (aria-hidden) ni lo que está plegado.
const budgets: [string, number][] = [
  ['Seis disciplinas bajo un mismo techo.', 40],
  ['Software que responde a una necesidad real.', 32],
  ['De la idea al lanzamiento.', 35],
  // Incluye las cinco cifras de etapa y el título del stack.
  ['Un proceso sin cajas negras.', 50],
  ['Por qué nos eligen.', 40],
  ['Un equipo. Un estándar.', 20],
  ['Cuatro fundadores con un mismo criterio.', 30],
  ['¿Empezamos?', 30],
];

test.use({ viewport: { width: 1440, height: 900 } });

test('ninguna sección de la home pasa su presupuesto de palabras', async ({ page }) => {
  await page.goto('/es/');
  for (const [name, max] of budgets) {
    const region = page.getByRole('region', { name, exact: true });
    const words = await region.evaluate((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('[aria-hidden="true"], .sr-only').forEach((n) => n.remove());
      // innerText respeta lo oculto: se mide el clon montado fuera de la vista.
      clone.style.cssText = 'position:absolute;left:-99999px;top:0;width:1440px';
      document.body.append(clone);
      const text = clone.innerText.replace(/\s+/g, ' ').trim();
      clone.remove();
      return text.split(' ').filter(Boolean).length;
    });
    expect(words, name).toBeLessThanOrEqual(max);
  }
});

test('el stack muestra solo íconos: el nombre queda para lectores de pantalla', async ({
  page,
}) => {
  await page.goto('/es/');
  const stack = page.getByRole('list', { name: 'Con qué lo construimos' });
  await expect(stack.getByRole('listitem').filter({ hasText: /^Supabase$/ })).toHaveCount(1);
  await expect(stack.locator('.tool span:not(.sr-only)')).toHaveCount(0);
});
