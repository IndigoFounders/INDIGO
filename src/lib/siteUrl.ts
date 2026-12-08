// Dirección pública del sitio. Aún no hay dominio propio: en Vercel se usa el de producción que la
// plataforma entrega al compilar. Con dominio propio basta definir SITE_URL.
type Env = Partial<Record<'SITE_URL' | 'VERCEL_PROJECT_PRODUCTION_URL', string | undefined>>;

export function resolveSiteUrl(env: Env): string {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, '');
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:4321';
}
