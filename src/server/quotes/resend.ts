// Envío de correos con la API REST de Resend (sin SDK: es una sola llamada).
import type { Mailer } from './ports';

interface Options {
  apiKey: string;
  from: string;
  fetch?: typeof globalThis.fetch;
}

export function createResendMailer({ apiKey, from, fetch = globalThis.fetch }: Options): Mailer {
  return {
    async send(email) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          html: email.html,
          ...(email.replyTo && { reply_to: email.replyTo }),
        }),
      });
      if (!response.ok) {
        throw new Error(`Resend respondió ${response.status}: ${await response.text()}`);
      }
    },
  };
}
