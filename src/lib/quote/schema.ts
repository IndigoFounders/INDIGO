// Esquema de la cotización, compartido por el formulario (validación por paso) y el servidor
// (validación final). Los errores son claves de src/i18n/dictionaries.ts.
import { z } from 'zod';

export const projectTypes = ['web', 'app', 'system', 'automation', 'ai', 'unsure'] as const;
export const stages = ['idea', 'design', 'existing'] as const;
export const timelines = ['asap', 'quarter', 'half', 'flexible'] as const;
export const budgets = ['b1', 'b2', 'b3', 'b4', 'unsure'] as const;

export const problemLimits = { min: 20, max: 5000 } as const;

const text = (max: number) => z.string().trim().max(max);

export const quoteSchema = z.object({
  locale: z.enum(['es', 'en']),
  projectTypes: z.array(z.enum(projectTypes), { error: 'quote.errors.types' }).min(1, {
    error: 'quote.errors.types',
  }),
  stage: z.enum(stages, { error: 'quote.errors.stage' }),
  problem: z
    .string()
    .trim()
    .min(problemLimits.min, { error: 'quote.errors.problem' })
    .max(problemLimits.max, { error: 'quote.errors.problemLong' }),
  timeline: z.enum(timelines, { error: 'quote.errors.timeline' }),
  budget: z.enum(budgets, { error: 'quote.errors.budget' }),
  name: text(200).min(1, { error: 'quote.errors.name' }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'quote.errors.email' }).max(254, { error: 'quote.errors.email' })),
  company: text(200).default(''),
  phone: text(40).default(''),
  privacy: z.literal(true, { error: 'quote.errors.privacy' }),
});

export type Quote = z.output<typeof quoteSchema>;
export type QuoteField = keyof Quote;

/** Lo que va llenando el formulario: todo opcional hasta el envío. */
export type QuoteDraft = {
  locale: 'es' | 'en';
  projectTypes: (typeof projectTypes)[number][];
  stage: (typeof stages)[number] | '';
  problem: string;
  timeline: (typeof timelines)[number] | '';
  budget: (typeof budgets)[number] | '';
  name: string;
  email: string;
  company: string;
  phone: string;
  privacy: boolean;
};

export const emptyDraft: QuoteDraft = {
  locale: 'es',
  projectTypes: [],
  stage: '',
  problem: '',
  timeline: '',
  budget: '',
  name: '',
  email: '',
  company: '',
  phone: '',
  privacy: false,
};

export const steps = [
  { id: 'needs', fields: ['projectTypes'] },
  { id: 'stage', fields: ['stage'] },
  { id: 'problem', fields: ['problem'] },
  { id: 'plan', fields: ['timeline', 'budget'] },
  { id: 'contact', fields: ['name', 'email', 'company', 'phone', 'privacy'] },
  { id: 'review', fields: [] },
] as const satisfies readonly { id: string; fields: readonly QuoteField[] }[];

export type StepId = (typeof steps)[number]['id'];
export type FieldErrors = Partial<Record<QuoteField, string>>;

/** Errores de todo el borrador, por campo (el primero de cada uno). */
export function fieldErrors(draft: unknown): FieldErrors {
  const result = quoteSchema.safeParse(draft);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as QuoteField;
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Errores solo de los campos de un paso. */
export function stepErrors(step: StepId, draft: QuoteDraft): FieldErrors {
  const fields = steps.find((s) => s.id === step)?.fields ?? [];
  const all = fieldErrors(draft);
  return Object.fromEntries(fields.filter((f) => all[f]).map((f) => [f, all[f]])) as FieldErrors;
}
