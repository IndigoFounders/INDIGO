import { describe, expect, it } from 'vitest';
import { adminRoute } from './adminRoutes';

describe('adminRoute', () => {
  it('reconoce las rutas del panel y cuáles son públicas', () => {
    expect(adminRoute('/es/admin')).toEqual({ locale: 'es', public: false });
    expect(adminRoute('/en/admin/proyectos/abc')).toEqual({ locale: 'en', public: false });
    expect(adminRoute('/es/admin/ingresar')).toEqual({ locale: 'es', public: true });
    expect(adminRoute('/es/admin/callback')).toEqual({ locale: 'es', public: true });
  });

  it('ignora el resto del sitio', () => {
    expect(adminRoute('/es/')).toBeNull();
    expect(adminRoute('/es/administracion')).toBeNull();
    expect(adminRoute('/fr/admin')).toBeNull();
  });
});
