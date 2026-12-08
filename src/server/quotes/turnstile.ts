// Verificación de Cloudflare Turnstile en el servidor.
import type { HumanCheck } from './ports';

interface Options {
  secret: string;
  fetch?: typeof globalThis.fetch;
}

export function createTurnstileCheck({ secret, fetch = globalThis.fetch }: Options): HumanCheck {
  return {
    async verify(token, ip) {
      if (!token) return false;
      const body = new URLSearchParams({ secret, response: token });
      if (ip) body.set('remoteip', ip);
      try {
        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          body,
        });
        const result = (await response.json()) as { success?: boolean };
        return result.success === true;
      } catch (error) {
        console.error('Turnstile no respondió', error);
        return false;
      }
    },
  };
}
