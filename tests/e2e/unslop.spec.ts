import { expect, test } from '@playwright/test';

// Fuera del hero, la home no usa los tics de las páginas hechas en serie: titulares que terminan
// en punto, etiquetas en versalitas espaciadas sobre los títulos, cifras de relleno, todo centrado.
test.use({ viewport: { width: 1440, height: 900 } });

test('los titulares de sección no terminan en punto', async ({ page }) => {
  await page.goto('/es/');
  const titles = await page.locator('main h2').allInnerTexts();
  expect(titles.length).toBeGreaterThan(5);
  for (const title of titles) expect(title.trim(), title).not.toMatch(/\.$/);
});

test('no hay etiquetas en versalitas espaciadas fuera del hero', async ({ page }) => {
  await page.goto('/es/');
  const offenders = await page.evaluate(() => {
    const hero = document.querySelector('.hero, #hero, [data-hero]');
    return [...document.querySelectorAll<HTMLElement>('main *')]
      .filter((el) => !hero?.contains(el) && !el.closest('[aria-hidden="true"], .sr-only'))
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
      .filter((el) => {
        const s = getComputedStyle(el);
        const spacing = parseFloat(s.letterSpacing) / parseFloat(s.fontSize);
        return s.textTransform === 'uppercase' && spacing > 0.08;
      })
      .map((el) => el.textContent!.trim());
  });
  expect(offenders).toEqual([]);
});

test('no hay una fila de cifras de relleno', async ({ page }) => {
  await page.goto('/es/');
  await expect(page.getByRole('definition').filter({ hasText: /^\d+$/ })).toHaveCount(0);
});

test('«Por qué nos eligen» se lee alineado a la izquierda, no centrado', async ({ page }) => {
  await page.goto('/es/');
  const align = await page
    .getByRole('heading', { name: 'Por qué nos eligen' })
    .evaluate((el) => getComputedStyle(el).textAlign);
  expect(['start', 'left']).toContain(align);
});

test('el equipo se presenta con nombre y rol, sin iniciales de relleno', async ({ page }) => {
  await page.goto('/es/');
  const people = page.getByRole('region', { name: /Cuatro fundadores/ }).getByRole('listitem');
  await expect(people).toHaveCount(4);
  for (const text of await people.allInnerTexts()) expect(text).not.toMatch(/^[A-ZÁÉÍÓÚÑ]{2}\s/);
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
