import { expect, test } from '@playwright/test';

// Pasada /unslop de la home fuera del hero: el detalle queda callado para que se lean los
// titulares, Norte y el portal de seguimiento.

test('la home ya no muestra la banda de cifras', async ({ page }) => {
  await page.goto('/es/');
  await expect(page.locator('#servicios dl')).toHaveCount(0);
  await expect(page.locator('[data-count]')).toHaveCount(0);
});

test('las etiquetas pequeñas van en minúsculas normales, sin espaciado ancho', async ({ page }) => {
  await page.goto('/es/');
  const offenders = await page.evaluate(() => {
    const out: string[] = [];
    // El hero y la maqueta de Norte (otro sitio dentro de Safari) quedan fuera.
    const scope = [...document.querySelectorAll('main > :not(:first-child)')];
    for (const root of scope) {
      for (const el of root.querySelectorAll<HTMLElement>('*')) {
        if (el.closest('.safari, [aria-hidden="true"], .font-display')) continue;
        if (
          !el.childNodes.length ||
          ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())
        )
          continue;
        const s = getComputedStyle(el);
        const size = parseFloat(s.fontSize);
        if (size >= 20) continue;
        const spacing = parseFloat(s.letterSpacing) || 0;
        if (s.textTransform === 'uppercase' || spacing > size * 0.05) {
          out.push(`${el.className || el.tagName}: ${el.textContent!.trim().slice(0, 30)}`);
        }
      }
    }
    return out;
  });
  expect(offenders).toEqual([]);
});

test('la línea del proceso y la ruta de crecimiento no brillan', async ({ page }) => {
  await page.goto('/es/');
  const glow = await page.evaluate(() => {
    const steps = document.querySelector('.steps')!;
    const here = document.querySelector('.route li.here')!;
    return [
      getComputedStyle(steps, '::after').boxShadow,
      getComputedStyle(here, '::before').boxShadow,
    ];
  });
  expect(glow).toEqual(['none', 'none']);
});

test('los textos cortos terminan sin punto', async ({ page }) => {
  await page.goto('/es/');
  const texts = await page
    .locator('.build .group > p, .why .reasons p, .hub .text, #equipo .role')
    .allInnerTexts();
  expect(texts.length).toBeGreaterThan(8);
  for (const text of texts) expect(text.trim(), text).not.toMatch(/\.$/);
});

test('«Por qué nos eligen» deja solo el logo que gira, sin rombos punteados', async ({ page }) => {
  await page.goto('/es/');
  await expect(page.locator('.why .before')).toHaveCount(0);
  await expect(page.locator('.why .after')).toHaveCount(1);
});

test('«El estándar» muestra un solo portal de seguimiento con las cinco etapas', async ({
  page,
}) => {
  await page.goto('/es/');
  const portal = page.locator('.standard .portal');
  await expect(portal).toHaveCount(1);
  await expect(portal.locator('.code')).toContainText(/IND-[A-Z0-9]{4}-[A-Z0-9]{2}/);
  for (const stage of ['Descubrimiento', 'Diseño', 'Desarrollo', 'Validación', 'Entrega']) {
    await expect(portal.getByText(stage, { exact: true })).toBeVisible();
  }
});

test('el stack es una grilla quieta y pareja', async ({ page }) => {
  await page.goto('/es/');
  const list = page.getByRole('list', { name: 'Con qué lo construimos' });
  await expect(page.locator('.marquee')).toHaveCount(0);
  const items = list.getByRole('listitem');
  await expect(items).toHaveCount(38);
  const animation = await list.evaluate((el) =>
    [...el.querySelectorAll('*')].some((n) => getComputedStyle(n).animationName !== 'none'),
  );
  expect(animation).toBe(false);
});

test('en el escritorio el stack ocupa como mucho dos filas', async ({ page, isMobile }) => {
  test.skip(isMobile, 'solo escritorio');
  await page.goto('/es/');
  const tops = await page
    .getByRole('list', { name: 'Con qué lo construimos' })
    .getByRole('listitem')
    .evaluateAll(
      (els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size,
    );
  expect(tops).toBeLessThanOrEqual(2);
});

test('las tarjetas del equipo son bajas: sin iniciales gigantes', async ({ page }) => {
  await page.goto('/es/');
  const heights = await page
    .locator('#equipo li')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  for (const h of heights) expect(h).toBeLessThanOrEqual(180);
});

test('sobre secciones claras el logo de la barra conserva su índigo: solo el nombre se invierte', async ({
  page,
}) => {
  await page.goto('/es/');
  await page.evaluate(() => {
    const top = document.querySelector('#por-que')!.getBoundingClientRect().top;
    scrollBy(0, top + 80);
  });
  const header = page.locator('.site-header');
  await expect(header).toHaveAttribute('data-tone-l', 'light');
  const filters = () =>
    header.evaluate((el) => {
      const f = (sel: string) => {
        let n: Element | null = el.querySelector(sel);
        const out: string[] = [];
        while (n && n !== el.parentElement) {
          out.push(getComputedStyle(n).filter);
          n = n.parentElement;
        }
        return out.filter((x) => x !== 'none');
      };
      return { mark: f('.mark svg'), word: f('.wordmark') };
    });
  // El filtro tiene transición: se espera a que se asiente.
  await expect.poll(async () => (await filters()).word).toContain('invert(1)');
  expect((await filters()).mark).toEqual([]);
});
