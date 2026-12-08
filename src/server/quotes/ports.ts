// Interfaces de los servicios externos del cotizador. Las implementaciones reales (Supabase,
// Resend, Turnstile) viven aparte; las pruebas usan los dobles de doubles.ts.
import type { Quote } from '../../lib/quote/schema';

export interface SavedQuote {
  quoteId: string;
  projectId: string;
}

export interface QuoteStore {
  /** Guarda la cotización y crea su proyecto. Lanza CodeTakenError si el hash ya existe. */
  create(quote: Quote, codeHash: string): Promise<SavedQuote>;
}

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export interface Mailer {
  send(email: Email): Promise<void>;
}

export interface RateLimiter {
  /** Cuenta un intento; devuelve false si la clave ya agotó su cupo. */
  take(key: string): Promise<boolean>;
}

export interface HumanCheck {
  verify(token: string | undefined, ip: string | undefined): Promise<boolean>;
}

export class CodeTakenError extends Error {
  constructor() {
    super('El código de seguimiento ya existe');
    this.name = 'CodeTakenError';
  }
}
