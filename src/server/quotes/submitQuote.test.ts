import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDraft } from '../../lib/quote/schema';
import { createMemoryQuoteStore, createMemoryRateLimiter, createRecordingMailer } from './doubles';
import { CodeTakenError, submitQuote, type QuoteDeps } from './submitQuote';

const payload = {
  ...emptyDraft,
  locale: 'es',
  projectTypes: ['web'],
  stage: 'idea',
  problem: 'Necesitamos una tienda online para vender en todo el país.',
  timeline: 'quarter',
  budget: 'b2',
  name: 'Ana Pérez',
  email: 'ana@empresa.bo',
  company: 'Empresa SRL',
  privacy: true,
  turnstileToken: 'ok',
};

let deps: QuoteDeps;
let store: ReturnType<typeof createMemoryQuoteStore>;
let mailer: ReturnType<typeof createRecordingMailer>;

beforeEach(() => {
  store = createMemoryQuoteStore();
  mailer = createRecordingMailer();
  let n = 0;
  deps = {
    store,
    mailer,
    limiter: createMemoryRateLimiter(3),
    humanCheck: { verify: async (token) => token === 'ok' },
    hashCode: (code) => `hash:${code}`,
    hashIp: (ip) => `ip:${ip}`,
    newCode: () => `IND-0000-000${n++}`,
    notifyTo: 'equipo@indigo.test',
    siteUrl: 'https://indigo.test',
  };
});

describe('submitQuote', () => {
  it('guarda la cotización con el hash del código, nunca el código', async () => {
    const result = await submitQuote(payload, { ip: '1.1.1.1' }, deps);
    expect(result).toEqual({ ok: true, code: 'IND-0000-0000' });
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0]!.codeHash).toBe('hash:IND-0000-0000');
    expect(JSON.stringify(store.saved)).not.toContain('"IND-0000-0000"');
    expect(store.saved[0]!.quote.email).toBe('ana@empresa.bo');
  });

  it('envía el código al cliente y avisa al equipo', async () => {
    await submitQuote(payload, { ip: '1.1.1.1' }, deps);
    const [client, team] = mailer.sent;
    expect(client!.to).toBe('ana@empresa.bo');
    expect(client!.text).toContain('IND-0000-0000');
    expect(client!.text).toContain('https://indigo.test/es/seguimiento');
    expect(team!.to).toBe('equipo@indigo.test');
    expect(team!.replyTo).toBe('ana@empresa.bo');
    expect(team!.text).toContain('Necesitamos una tienda online');
    expect(team!.text).not.toContain('IND-0000-0000');
  });

  it('escribe al cliente en su idioma', async () => {
    await submitQuote({ ...payload, locale: 'en' }, { ip: '1.1.1.1' }, deps);
    expect(mailer.sent[0]!.subject).toMatch(/your/i);
    expect(mailer.sent[0]!.text).toContain('https://indigo.test/en/seguimiento');
  });

  it('si el correo falla, la cotización igual queda guardada', async () => {
    deps.mailer = {
      send: async () => {
        throw new Error('Resend caído');
      },
    };
    const result = await submitQuote(payload, { ip: '1.1.1.1' }, deps);
    expect(result.ok).toBe(true);
    expect(store.saved).toHaveLength(1);
  });

  it('devuelve los errores por campo si los datos no son válidos', async () => {
    const result = await submitQuote({ ...payload, email: 'nope' }, { ip: '1.1.1.1' }, deps);
    expect(result).toEqual({ ok: false, status: 400, errors: { email: 'quote.errors.email' } });
    expect(store.saved).toHaveLength(0);
  });

  it('rechaza si la verificación anti-bots falla', async () => {
    const result = await submitQuote({ ...payload, turnstileToken: 'x' }, { ip: '1.1.1.1' }, deps);
    expect(result).toMatchObject({ ok: false, status: 403 });
    expect(store.saved).toHaveLength(0);
  });

  it('si el honeypot viene lleno, finge éxito y no guarda nada', async () => {
    const result = await submitQuote({ ...payload, website: 'spam.com' }, { ip: '1.1.1.1' }, deps);
    expect(result.ok).toBe(true);
    expect(store.saved).toHaveLength(0);
    expect(mailer.sent).toHaveLength(0);
  });

  it('limita los envíos por IP', async () => {
    for (let i = 0; i < 3; i++) await submitQuote(payload, { ip: '2.2.2.2' }, deps);
    const blocked = await submitQuote(payload, { ip: '2.2.2.2' }, deps);
    expect(blocked).toMatchObject({ ok: false, status: 429 });
    const other = await submitQuote(payload, { ip: '3.3.3.3' }, deps);
    expect(other.ok).toBe(true);
  });

  it('si el código ya existe, genera otro', async () => {
    const taken = store.create;
    let first = true;
    store.create = async (quote, codeHash) => {
      if (first) {
        first = false;
        throw new CodeTakenError();
      }
      return taken(quote, codeHash);
    };
    const result = await submitQuote(payload, { ip: '1.1.1.1' }, deps);
    expect(result).toEqual({ ok: true, code: 'IND-0000-0001' });
  });

  it('si la base falla, avisa con un error del servidor', async () => {
    store.create = async () => {
      throw new Error('Supabase caído');
    };
    const result = await submitQuote(payload, { ip: '1.1.1.1' }, deps);
    expect(result).toEqual({ ok: false, status: 500, error: 'server' });
    expect(mailer.sent).toHaveLength(0);
  });

  it('escapa el HTML que escribe el cliente en los correos', async () => {
    await submitQuote(
      {
        ...payload,
        name: '<script>x</script>',
        problem: 'Quiero <img src=x onerror=alert(1)> en mi web',
      },
      { ip: '1.1.1.1' },
      deps,
    );
    for (const email of mailer.sent) {
      expect(email.html).not.toContain('<script>');
      expect(email.html).not.toContain('<img');
    }
  });
});
