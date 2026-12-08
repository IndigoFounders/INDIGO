// Panel admin: qué datos maneja y las interfaces que lo separan de Supabase. La implementación real
// está en supabase.ts y la de desarrollo en src/server/dev/memoryDb.ts.
import type { Phase, PhaseState } from '../tracking/ports';

export const quoteStatuses = ['new', 'reviewing', 'accepted', 'discarded'] as const;
export type QuoteStatus = (typeof quoteStatuses)[number];

export interface QuoteSummary {
  id: string;
  status: QuoteStatus;
  name: string;
  company: string;
  email: string;
  projectTypes: string[];
  createdAt: string;
}

export interface QuoteDetail extends QuoteSummary {
  locale: 'es' | 'en';
  stage: string;
  problem: string;
  timeline: string;
  budget: string;
  phone: string;
  adminNotes: string;
  projectId: string | null;
}

export interface ProjectSummary {
  id: string;
  name: string;
  currentPhase: Phase;
  progress: number;
  updatedAt: string;
}

export interface ProjectDetail extends ProjectSummary {
  contactId: string | null;
  client: { name: string; email: string; locale: 'es' | 'en' } | null;
  phases: { phase: Phase; state: PhaseState; startsOn: string | null; endsOn: string | null }[];
  updates: { id: string; bodyEs: string; bodyEn: string; publishedAt: string }[];
  items: {
    id: string;
    kind: 'link' | 'file';
    title: string;
    url: string | null;
    storagePath: string | null;
  }[];
}

export interface TeamMember {
  id: string;
  name: string;
  roleEs: string;
  roleEn: string;
  email: string | null;
  position: number;
}

export type TeamMemberInput = Omit<TeamMember, 'id'>;

export interface AdminRepo {
  listQuotes(status?: QuoteStatus): Promise<QuoteSummary[]>;
  getQuote(id: string): Promise<QuoteDetail | null>;
  updateQuote(id: string, patch: { status: QuoteStatus; adminNotes: string }): Promise<void>;

  listProjects(): Promise<ProjectSummary[]>;
  getProject(id: string): Promise<ProjectDetail | null>;
  updateProject(
    id: string,
    patch: { name: string; currentPhase: Phase; progress: number; contactId: string | null },
  ): Promise<void>;
  updatePhase(
    projectId: string,
    phase: Phase,
    patch: { state: PhaseState; startsOn: string | null; endsOn: string | null },
  ): Promise<void>;
  addUpdate(projectId: string, update: { bodyEs: string; bodyEn: string }): Promise<void>;
  deleteUpdate(projectId: string, updateId: string): Promise<void>;
  addLink(projectId: string, link: { title: string; url: string }): Promise<void>;
  addFile(
    projectId: string,
    file: { title: string; name: string; type: string; data: ArrayBuffer },
  ): Promise<void>;
  deleteItem(projectId: string, itemId: string): Promise<void>;
  setCodeHash(projectId: string, codeHash: string): Promise<void>;

  listTeam(): Promise<TeamMember[]>;
  saveMember(id: string | null, member: TeamMemberInput): Promise<void>;
  deleteMember(id: string): Promise<void>;
}

/** Sesión del panel, atada a las cookies de la petición. */
export interface AdminAuth {
  /** Envía el enlace mágico si el correo es admin. No dice si lo es (no revela la lista). */
  requestLink(email: string, redirectTo: string): Promise<{ devLink?: string }>;
  /** Completa el ingreso con lo que trae el enlace. */
  completeLogin(params: URLSearchParams): Promise<boolean>;
  /** El correo del admin con sesión, o null. */
  currentAdmin(): Promise<string | null>;
  signOut(): Promise<void>;
}
