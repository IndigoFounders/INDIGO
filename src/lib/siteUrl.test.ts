import { describe, expect, it } from 'vitest';
import { resolveSiteUrl } from './siteUrl';

describe('resolveSiteUrl', () => {
  it('usa SITE_URL si existe (el día que haya dominio propio)', () => {
    expect(
      resolveSiteUrl({
        SITE_URL: 'https://indigo.bo/',
        VERCEL_PROJECT_PRODUCTION_URL: 'x.vercel.app',
      }),
    ).toBe('https://indigo.bo');
  });

  it('si no, usa el dominio de producción que da Vercel al compilar', () => {
    expect(resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'indigo-abc.vercel.app' })).toBe(
      'https://indigo-abc.vercel.app',
    );
  });

  it('en local cae en localhost', () => {
    expect(resolveSiteUrl({})).toBe('http://localhost:4321');
  });
});
