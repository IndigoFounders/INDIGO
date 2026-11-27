import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Regla de marca: el dorado vive solo en el logo (src/lib/brand.ts) y en su escena 3D.
// La interfaz (botones, textos, acentos) es blanco y negro.
const root = join(import.meta.dirname, '..');
const allowed = new Set([
  'lib/brand.ts',
  'components/hero/markGeometry.ts',
  'components/hero/MarkScene.svelte',
]);

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });

describe('uso del dorado', () => {
  it('ningún componente, página o estilo de interfaz usa dorado', () => {
    const offenders = files(root)
      .filter((path) => /\.(astro|svelte|css|ts)$/.test(path) && !path.endsWith('.test.ts'))
      .filter((path) => !allowed.has(relative(root, path)))
      .filter((path) => /gold/i.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(offenders).toEqual([]);
  });
});
