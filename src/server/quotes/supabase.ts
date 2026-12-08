// Adaptadores de Supabase para el cotizador. Usan funciones de la base (ver la migración
// 20261208000000_quote_submission.sql) para que cotización, proyecto y fases nazcan juntos.
import type { SupabaseClient } from '@supabase/supabase-js';
import { CodeTakenError, type QuoteStore, type RateLimiter } from './ports';

export type RpcClient = Pick<SupabaseClient, 'rpc'>;

export function createSupabaseQuoteStore(client: RpcClient): QuoteStore {
  return {
    async create(quote, codeHash) {
      const { data, error } = await client.rpc('create_quote_with_project', {
        p_quote: {
          locale: quote.locale,
          project_types: quote.projectTypes,
          stage: quote.stage,
          problem: quote.problem,
          timeline: quote.timeline,
          budget: quote.budget,
          name: quote.name,
          email: quote.email,
          company: quote.company,
          phone: quote.phone,
        },
        p_code_hash: codeHash,
        p_project_name: quote.company || quote.name,
      });
      if (error) {
        if (error.code === '23505') throw new CodeTakenError();
        throw new Error(`Supabase: ${error.message}`);
      }
      const row = (data as { quote_id: string; project_id: string }[])[0]!;
      return { quoteId: row.quote_id, projectId: row.project_id };
    },
  };
}

export function createSupabaseRateLimiter(
  client: RpcClient,
  { max, windowSeconds }: { max: number; windowSeconds: number },
): RateLimiter {
  return {
    async take(key) {
      const { data, error } = await client.rpc('take_rate_limit', {
        p_bucket: key,
        p_max: max,
        p_window: `${windowSeconds} seconds`,
      });
      if (error) {
        console.error('No se pudo consultar el límite de envíos', error);
        return true;
      }
      return data === true;
    },
  };
}
