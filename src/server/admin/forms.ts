// Formularios del panel: cada uno lleva un campo `intent` y se valida con zod antes de tocar la base.
import { z } from 'zod';
import { phases } from '../tracking/ports';
import { quoteStatuses } from './ports';

export const maxFileBytes = 50 * 1024 * 1024;

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1);
const optionalDate = z
  .string()
  .trim()
  .transform((v) => v || null)
  .pipe(z.iso.date().nullable());
const optionalId = z
  .string()
  .trim()
  .transform((v) => v || null);

const schema = z.discriminatedUnion('intent', [
  z.object({ intent: z.literal('quote'), status: z.enum(quoteStatuses), adminNotes: text(5000) }),
  z.object({
    intent: z.literal('project'),
    name: required(200),
    currentPhase: z.enum(phases),
    progress: z.coerce.number().int().min(0).max(100),
    contactId: optionalId,
  }),
  z.object({
    intent: z.literal('phase'),
    phase: z.enum(phases),
    state: z.enum(['pending', 'active', 'done']),
    startsOn: optionalDate,
    endsOn: optionalDate,
  }),
  z.object({ intent: z.literal('update'), bodyEs: required(5000), bodyEn: text(5000) }),
  z.object({ intent: z.literal('deleteUpdate'), id: required(100) }),
  z.object({
    intent: z.literal('link'),
    title: required(200),
    url: z.url({ protocol: /^https?$/ }).max(2000),
  }),
  z.object({
    intent: z.literal('file'),
    title: required(200),
    file: z
      .instanceof(File)
      .refine((f) => f.size > 0 && f.size <= maxFileBytes, { message: 'size' }),
  }),
  z.object({ intent: z.literal('deleteItem'), id: required(100) }),
  z.object({ intent: z.literal('regenerate') }),
  z.object({
    intent: z.literal('member'),
    id: optionalId,
    name: required(200),
    roleEs: required(200),
    roleEn: required(200),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .transform((v) => v || null)
      .pipe(z.email().nullable()),
    position: z.coerce.number().int().min(0).max(999),
  }),
  z.object({ intent: z.literal('deleteMember'), id: required(100) }),
]);

export type AdminForm = z.output<typeof schema>;

export function parseAdminForm(data: FormData): { ok: true; value: AdminForm } | { ok: false } {
  const result = schema.safeParse(Object.fromEntries(data.entries()));
  return result.success ? { ok: true, value: result.data } : { ok: false };
}
