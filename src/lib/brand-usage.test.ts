import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Regla de marca: los colores viven en dos lugares, la paleta (src/lib/brand.ts) y los tokens
// (src/styles/global.css). Componentes y páginas usan tokens, nunca colores sueltos en hex ni
// en rgb() con números: para transparencias, color-mix() con un token.
const root = join(import.meta.dirname, '..');
const allowed = new Set(['lib/brand.ts', 'styles/global.css']);

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });

describe('uso del color', () => {
  it('ningún componente, página o estilo escribe colores en hex', () => {
    const offenders = files(root)
      .filter((path) => /\.(astro|svelte|css|ts)$/.test(path) && !path.endsWith('.test.ts'))
      .filter((path) => !allowed.has(relative(root, path)))
      .filter((path) => /#[0-9a-f]{6}\b/i.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(offenders).toEqual([]);
  });

  it('ningún componente, página o estilo escribe colores en rgb() con números', () => {
    const offenders = files(root)
      .filter((path) => /\.(astro|svelte|css|ts)$/.test(path) && !path.endsWith('.test.ts'))
      .filter((path) => !allowed.has(relative(root, path)))
      .filter((path) => /rgba?\(\s*\d/i.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(offenders).toEqual([]);
  });
});
