// Caso de uso «ver mi proyecto»: limita intentos por IP (una pausa corta y otra larga, así probar
// códigos al azar no sirve), normaliza el código y busca por su hash.
import { normalizeCode } from '../../lib/quote/trackingCode';
import type { RateLimiter } from '../quotes/ports';
import type { ProjectReader, ProjectView } from './ports';

export interface TrackDeps {
  reader: ProjectReader;
  /** Se consultan en orden; basta que uno diga que no. */
  limiters: RateLimiter[];
  hashCode: (code: string) => string;
  hashIp: (ip: string) => string;
}

export type TrackResult =
  | { ok: true; project: ProjectView }
  | { ok: false; status: 400 | 404 | 429 | 500; error: 'format' | 'notFound' | 'rate' | 'server' };

export async function lookupProject(
  payload: { code?: unknown; locale?: unknown },
  context: { ip: string | undefined },
  deps: TrackDeps,
): Promise<TrackResult> {
  const key = `track:${deps.hashIp(context.ip ?? 'unknown')}`;
  for (const [i, limiter] of deps.limiters.entries()) {
    if (!(await limiter.take(`${key}:${i}`))) return { ok: false, status: 429, error: 'rate' };
  }

  const code = typeof payload.code === 'string' ? normalizeCode(payload.code) : null;
  if (!code) return { ok: false, status: 400, error: 'format' };
  const locale = payload.locale === 'en' ? 'en' : 'es';

  try {
    const project = await deps.reader.find(deps.hashCode(code), locale);
    return project ? { ok: true, project } : { ok: false, status: 404, error: 'notFound' };
  } catch (error) {
    console.error('No se pudo leer el proyecto', error);
    return { ok: false, status: 500, error: 'server' };
  }
}
