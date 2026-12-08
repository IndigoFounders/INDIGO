// POST /api/track: devuelve el proyecto de un código. Por POST y no por URL, para que el código no
// quede en historiales ni registros. La lógica vive en src/server/tracking/lookupProject.ts.
import type { APIRoute } from 'astro';
import { trackDepsFromEnv } from '../../server/tracking/config';
import { lookupProject } from '../../server/tracking/lookupProject';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const raw = await request.text();
  if (raw.length > 2_000) return json({ error: 'format' }, 413);
  let payload: { code?: unknown; locale?: unknown };
  try {
    payload = JSON.parse(raw) ?? {};
  } catch {
    return json({ error: 'format' }, 400);
  }

  const config = trackDepsFromEnv(process.env, { production: import.meta.env.PROD });
  if (!config.ok) {
    console.error(`Seguimiento sin configurar; faltan: ${config.missing.join(', ')}`);
    return json({ error: 'server' }, 503);
  }

  let ip: string | undefined;
  try {
    ip = clientAddress;
  } catch {
    ip = undefined;
  }

  const result = await lookupProject(payload, { ip }, config.deps);
  return result.ok
    ? json({ project: result.project })
    : json({ error: result.error }, result.status);
};
