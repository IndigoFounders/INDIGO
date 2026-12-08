import { describe, expect, it, vi } from 'vitest';
import { createHasher } from './hash';
import { createResendMailer } from './resend';
import { createTurnstileCheck } from './turnstile';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('createHasher', () => {
  it('da siempre la misma huella para el mismo código y otra con otra clave', () => {
    const a = createHasher('clave-a');
    const b = createHasher('clave-b');
    expect(a('IND-7K3M-Q9XA')).toBe(a('IND-7K3M-Q9XA'));
    expect(a('IND-7K3M-Q9XA')).toMatch(/^[0-9a-f]{64}$/);
    expect(a('IND-7K3M-Q9XA')).not.toBe(b('IND-7K3M-Q9XA'));
    expect(a('IND-7K3M-Q9XA')).not.toContain('7K3M');
  });
});

describe('createResendMailer', () => {
  it('envía por la API de Resend con la clave y el remitente', async () => {
    const fetch = vi.fn(async () => json({ id: '1' }));
    const mailer = createResendMailer({
      apiKey: 're_123',
      from: 'INDIGO <hola@indigo.test>',
      fetch,
    });
    await mailer.send({
      to: 'a@b.co',
      subject: 'Hola',
      text: 't',
      html: '<p>h</p>',
      replyTo: 'c@d.co',
    });
    expect(fetch).toHaveBeenCalledWith('https://api.resend.com/emails', expect.any(Object));
    const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_123');
    expect(JSON.parse(init.body as string)).toEqual({
      from: 'INDIGO <hola@indigo.test>',
      to: ['a@b.co'],
      subject: 'Hola',
      text: 't',
      html: '<p>h</p>',
      reply_to: 'c@d.co',
    });
  });

  it('lanza un error si Resend responde con error', async () => {
    const fetch = vi.fn(async () => json({ message: 'invalid' }, 422));
    const mailer = createResendMailer({ apiKey: 'k', from: 'f@x.co', fetch });
    await expect(mailer.send({ to: 'a@b.co', subject: 's', text: 't', html: 'h' })).rejects.toThrow(
      /422/,
    );
  });
});

describe('createTurnstileCheck', () => {
  it('pregunta a Cloudflare con el token y la IP', async () => {
    const fetch = vi.fn(async () => json({ success: true }));
    const check = createTurnstileCheck({ secret: 's3cr3t', fetch });
    expect(await check.verify('tok', '1.2.3.4')).toBe(true);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    const body = init.body as URLSearchParams;
    expect(body.get('secret')).toBe('s3cr3t');
    expect(body.get('response')).toBe('tok');
    expect(body.get('remoteip')).toBe('1.2.3.4');
  });

  it('rechaza sin token, con respuesta negativa o si Cloudflare falla', async () => {
    const no = createTurnstileCheck({
      secret: 's',
      fetch: vi.fn(async () => json({ success: false })),
    });
    expect(await no.verify('tok', undefined)).toBe(false);
    expect(await no.verify(undefined, undefined)).toBe(false);
    const down = createTurnstileCheck({
      secret: 's',
      fetch: vi.fn(async () => {
        throw new Error('red');
      }),
    });
    expect(await down.verify('tok', undefined)).toBe(false);
  });
});
