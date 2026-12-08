// Lo que ve el cliente de su proyecto y la interfaz para leerlo. La implementación real está en
// supabase.ts; en desarrollo se usa memory.ts.

export const phases = [
  'quote_received',
  'proposal',
  'design',
  'development',
  'qa',
  'documentation',
  'delivered',
] as const;
export type Phase = (typeof phases)[number];
export type PhaseState = 'pending' | 'active' | 'done';

export interface ProjectView {
  name: string;
  currentPhase: Phase;
  progress: number;
  updatedAt: string;
  phases: { phase: Phase; state: PhaseState; startsOn: string | null; endsOn: string | null }[];
  /** De la más nueva a la más antigua, en el idioma pedido. */
  updates: { body: string; publishedAt: string }[];
  /** Enlaces y archivos; los archivos llevan un enlace firmado que vence en minutos. */
  items: { kind: 'link' | 'file'; title: string; url: string }[];
  contact: { name: string; role: string; email: string | null } | null;
}

export interface ProjectReader {
  find(codeHash: string, locale: 'es' | 'en'): Promise<ProjectView | null>;
}
