// Dobles en memoria: para pruebas y para `astro dev` sin claves de Supabase ni Resend.
import type { Quote } from '../../lib/quote/schema';
import {
  CodeTakenError,
  type Email,
  type Mailer,
  type QuoteStore,
  type RateLimiter,
} from './ports';

export function createMemoryQuoteStore() {
  const saved: { quote: Quote; codeHash: string; quoteId: string }[] = [];
  const store: QuoteStore & { saved: typeof saved } = {
    saved,
    async create(quote, codeHash) {
      if (saved.some((s) => s.codeHash === codeHash)) throw new CodeTakenError();
      const quoteId = `quote-${saved.length + 1}`;
      saved.push({ quote, codeHash, quoteId });
      return { quoteId, projectId: `project-${saved.length}` };
    },
  };
  return store;
}

export function createRecordingMailer() {
  const sent: Email[] = [];
  const mailer: Mailer & { sent: Email[] } = {
    sent,
    async send(email) {
      sent.push(email);
    },
  };
  return mailer;
}

export function createMemoryRateLimiter(max: number, windowMs = 60 * 60 * 1000) {
  const hits = new Map<string, number[]>();
  const limiter: RateLimiter = {
    async take(key) {
      const now = Date.now();
      const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
      if (recent.length >= max) return false;
      recent.push(now);
      hits.set(key, recent);
      return true;
    },
  };
  return limiter;
}
