import { describe, expect, it } from 'vitest';
import { budgets, emptyDraft, quoteSchema, stepErrors, steps, type QuoteDraft } from './schema';

const valid: QuoteDraft = {
  ...emptyDraft,
  locale: 'es',
  projectTypes: ['web', 'ai'],
  stage: 'idea',
  problem: 'Necesitamos un sistema para gestionar pedidos de nuestras tres sucursales.',
  timeline: 'quarter',
  budget: 'b2',
  name: 'Ana Pérez',
  email: 'ana@empresa.bo',
  company: 'Empresa SRL',
  phone: '+591 70000000',
  privacy: true,
};

describe('quoteSchema', () => {
  it('acepta una cotización completa', () => {
    expect(quoteSchema.safeParse(valid).success).toBe(true);
  });

  it('limpia espacios y pone el correo en minúsculas', () => {
    const parsed = quoteSchema.parse({ ...valid, name: '  Ana  ', email: ' ANA@Empresa.BO ' });
    expect(parsed.name).toBe('Ana');
    expect(parsed.email).toBe('ana@empresa.bo');
  });

  it('empresa y teléfono son opcionales', () => {
    expect(quoteSchema.safeParse({ ...valid, company: '', phone: '' }).success).toBe(true);
  });

  it.each([
    ['sin tipo de proyecto', { projectTypes: [] }],
    ['tipo desconocido', { projectTypes: ['blockchain'] }],
    ['problema demasiado corto', { problem: 'hola' }],
    ['problema demasiado largo', { problem: 'a'.repeat(5001) }],
    ['correo inválido', { email: 'ana@' }],
    ['sin nombre', { name: '   ' }],
    ['sin aceptar la privacidad', { privacy: false }],
    ['presupuesto inventado', { budget: 'millones' }],
    ['idioma desconocido', { locale: 'fr' }],
  ])('rechaza: %s', (_, patch) => {
    expect(quoteSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it('los rangos de presupuesto incluyen «aún no sé»', () => {
    expect(budgets).toContain('unsure');
  });
});

describe('stepErrors', () => {
  it('cada paso valida solo sus campos', () => {
    const draft = { ...emptyDraft, locale: 'es' as const, projectTypes: ['web' as const] };
    expect(stepErrors('needs', draft)).toEqual({});
    expect(stepErrors('problem', draft)).toEqual({ problem: 'quote.errors.problem' });
  });

  it('devuelve la clave de traducción del error de cada campo', () => {
    const errors = stepErrors('contact', { ...emptyDraft, locale: 'es' });
    expect(errors).toEqual({
      name: 'quote.errors.name',
      email: 'quote.errors.email',
      privacy: 'quote.errors.privacy',
    });
  });

  it('los pasos van en el orden del plan', () => {
    expect(steps.map((s) => s.id)).toEqual([
      'needs',
      'stage',
      'problem',
      'plan',
      'contact',
      'review',
    ]);
  });
});
