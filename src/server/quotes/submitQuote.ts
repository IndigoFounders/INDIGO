// Caso de uso «enviar cotización»: valida, frena bots y abusos, guarda la cotización con el hash de
// un código nuevo y envía los correos. Los servicios externos llegan por `deps`.
import { generateCode } from '../../lib/quote/trackingCode';
import { fieldErrors, quoteSchema, type FieldErrors } from '../../lib/quote/schema';
import { clientEmail, teamEmail } from './emails';
import {
  CodeTakenError,
  type HumanCheck,
  type Mailer,
  type QuoteStore,
  type RateLimiter,
} from './ports';

export { CodeTakenError } from './ports';

export interface QuoteDeps {
  store: QuoteStore;
  mailer: Mailer;
  limiter: RateLimiter;
  humanCheck: HumanCheck;
  hashCode: (code: string) => string;
  hashIp: (ip: string) => string;
  newCode?: () => string;
  notifyTo: string;
  siteUrl: string;
}

export type QuoteResult =
  | { ok: true; code: string }
  | { ok: false; status: 400; errors: FieldErrors }
  | { ok: false; status: 403 | 429 | 500; error: 'human' | 'rate' | 'server' };

const MAX_CODE_TRIES = 3;

export async function submitQuote(
  payload: unknown,
  context: { ip: string | undefined },
  deps: QuoteDeps,
): Promise<QuoteResult> {
  const newCode = deps.newCode ?? (() => generateCode());
  const extra = (payload ?? {}) as { website?: unknown; turnstileToken?: unknown };

  // Honeypot: un bot llena todo. Respondemos como si hubiera salido bien para no darle pistas.
  if (typeof extra.website === 'string' && extra.website.trim() !== '') {
    return { ok: true, code: newCode() };
  }

  const parsed = quoteSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, status: 400, errors: fieldErrors(payload) };
  const quote = parsed.data;

  const token = typeof extra.turnstileToken === 'string' ? extra.turnstileToken : undefined;
  if (!(await deps.humanCheck.verify(token, context.ip))) {
    return { ok: false, status: 403, error: 'human' };
  }

  if (!(await deps.limiter.take(`quote:${deps.hashIp(context.ip ?? 'unknown')}`))) {
    return { ok: false, status: 429, error: 'rate' };
  }

  let code: string;
  for (let attempt = 1; ; attempt++) {
    code = newCode();
    try {
      await deps.store.create(quote, deps.hashCode(code));
      break;
    } catch (error) {
      if (!(error instanceof CodeTakenError) || attempt >= MAX_CODE_TRIES) {
        console.error('No se pudo guardar la cotización', error);
        return { ok: false, status: 500, error: 'server' };
      }
    }
  }

  // La cotización ya está guardada: si un correo falla, se registra y el cliente igual ve su código.
  const results = await Promise.allSettled([
    deps.mailer.send(clientEmail(quote, code, deps.siteUrl)),
    deps.mailer.send(teamEmail(quote, deps.notifyTo)),
  ]);
  for (const r of results) {
    if (r.status === 'rejected')
      console.error('No se pudo enviar un correo de cotización', r.reason);
  }

  return { ok: true, code };
}
