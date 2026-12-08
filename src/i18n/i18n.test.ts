import { describe, expect, it } from 'vitest';
import { dictionaries } from './dictionaries';
import { defaultLocale, fill, locales, localizedPath, negotiateLocale, t } from './index';

const keysOf = (value: unknown, prefix = ''): string[] =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([k, v]) => keysOf(v, prefix ? `${prefix}.${k}` : k))
    : [prefix];

describe('locales', () => {
  it('soporta español e inglés, con español por defecto', () => {
    expect(locales).toEqual(['es', 'en']);
    expect(defaultLocale).toBe('es');
  });
});

describe('dictionaries', () => {
  it('el inglés tiene exactamente las mismas claves que el español', () => {
    expect(keysOf(dictionaries.en).sort()).toEqual(keysOf(dictionaries.es).sort());
  });

  it('no deja textos vacíos', () => {
    for (const locale of locales) {
      const empty = keysOf(dictionaries[locale]).filter(
        (key) => t(locale, key as never).trim() === '',
      );
      expect(empty, `claves vacías en ${locale}`).toEqual([]);
    }
  });
});

describe('t', () => {
  it('devuelve el texto del idioma pedido', () => {
    expect(t('es', 'site.tagline')).toBe('Ingeniería con criterio. Software con propósito.');
    expect(t('en', 'site.tagline')).toBe('Engineering with judgment. Software with purpose.');
  });
});

describe('localizedPath', () => {
  it('antepone el idioma a la ruta', () => {
    expect(localizedPath('es', '/')).toBe('/es/');
    expect(localizedPath('en', '/cotizar')).toBe('/en/cotizar');
  });

  it('acepta rutas sin barra inicial', () => {
    expect(localizedPath('en', 'seguimiento')).toBe('/en/seguimiento');
  });
});

describe('negotiateLocale', () => {
  it('elige el primer idioma soportado según Accept-Language', () => {
    expect(negotiateLocale('en-US,en;q=0.9,es;q=0.8')).toBe('en');
    expect(negotiateLocale('es-BO,es;q=0.9')).toBe('es');
  });

  it('respeta los pesos q aunque el orden sea otro', () => {
    expect(negotiateLocale('es;q=0.5,en;q=0.9')).toBe('en');
  });

  it('vuelve al español si no hay nada soportado o no hay cabecera', () => {
    expect(negotiateLocale('fr-FR,de;q=0.8')).toBe('es');
    expect(negotiateLocale(null)).toBe('es');
    expect(negotiateLocale('')).toBe('es');
  });
});

describe('fill', () => {
  it('reemplaza las variables {nombre} del texto', () => {
    expect(fill('Paso {n} de {total}', { n: 2, total: 6 })).toBe('Paso 2 de 6');
  });

  it('deja intactas las variables que no recibe', () => {
    expect(fill('Hola {name}', {})).toBe('Hola {name}');
  });
});
