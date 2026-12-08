// Guardia del panel: toda ruta /<idioma>/admin (salvo ingresar y callback) exige un admin con
// sesión. Deja en `locals.admin` el correo y los servicios del panel.
import { defineMiddleware } from 'astro:middleware';
import { adminRoute } from './lib/adminRoutes';
import { adminServices } from './server/admin/config';

export const onRequest = defineMiddleware(async (context, next) => {
  const route = adminRoute(context.url.pathname);
  if (!route || route.public) return next();

  const config = adminServices(context, process.env, {
    production: import.meta.env.PROD,
    siteUrl: (context.site ?? context.url).origin,
  });
  if (!config.ok) {
    console.error(`Panel sin configurar; faltan: ${config.missing.join(', ')}`);
    return new Response('Panel no configurado', { status: 503 });
  }
  const email = await config.services.auth.currentAdmin();
  if (!email) return context.redirect(`/${route.locale}/admin/ingresar`, 303);

  context.locals.admin = { email, ...config.services };
  const response = await next();
  response.headers.set('cache-control', 'no-store');
  response.headers.set('x-robots-tag', 'noindex');
  return response;
});
