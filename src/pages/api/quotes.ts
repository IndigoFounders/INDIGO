// POST /api/quotes: recibe la cotización del formulario. Toda la lógica vive en
// src/server/quotes/submitQuote.ts; aquí solo se adapta la petición HTTP.
import type { APIRoute } from 'astro';
import { quoteDepsFromEnv } from '../../server/quotes/config';
import { submitQuote } from '../../server/quotes/submitQuote';

export const prerender = false;

const MAX_BODY = 20_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: 'server' }, 413);
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: 'server' }, 400);
  }

  const config = quoteDepsFromEnv(process.env, {
    production: import.meta.env.PROD,
    siteUrl: (site ?? new URL(request.url)).origin,
  });
  if (!config.ok) {
    console.error(`Cotizador sin configurar; faltan: ${config.missing.join(', ')}`);
    return json({ error: 'server' }, 503);
  }

  let ip: string | undefined;
  try {
    ip = clientAddress;
  } catch {
    ip = undefined;
  }

  const result = await submitQuote(payload, { ip }, config.deps);
  if (result.ok) return json({ code: result.code });
  return 'errors' in result
    ? json({ errors: result.errors }, result.status)
    : json({ error: result.error }, result.status);
};
