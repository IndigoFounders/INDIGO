import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Dirección «Monolito»: la interfaz es blanco y negro absoluto. El único tono es el índigo de la
// marca (sus pruebas en indigo.test.ts); todo lo demás es gris.
describe('paleta monocroma', () => {
  it('fuera del índigo, todos los colores de global.css son grises (r = g = b)', () => {
    const css = readFileSync(join(import.meta.dirname, 'global.css'), 'utf8');
    // El rojo de error es semántico (formularios), no un acento de la interfaz.
    const tokens = css
      .split('\n')
      .filter((line) => !line.includes('--color-danger') && !line.includes('--color-indigo'))
      .join('\n');
    const hexes = [...tokens.matchAll(/#([0-9a-f]{6})\b/gi)].map((m) => m[1]!.toLowerCase());
    expect(hexes.length).toBeGreaterThan(4);
    const tinted = hexes.filter(
      (h) => !(h.slice(0, 2) === h.slice(2, 4) && h.slice(2, 4) === h.slice(4, 6)),
    );
    expect(tinted).toEqual([]);
  });

  it('los titulares usan Big Shoulders Display y el texto Hanken Grotesk', () => {
    const css = readFileSync(join(import.meta.dirname, 'global.css'), 'utf8');
    expect(css).toMatch(/--font-display:\s*'Big Shoulders Display Variable'/);
    expect(css).toMatch(/--font-sans:\s*'Hanken Grotesk Variable'/);
  });
});
