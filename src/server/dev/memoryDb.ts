// Base en memoria para `astro dev` y e2e: hace de almacén del cotizador, de lector del seguimiento
// y de repositorio del panel, para que lo cotizado se vea en el panel y lo editado allí lo vea el
// cliente, sin Supabase. Nunca se usa en producción.
import type { Quote } from '../../lib/quote/schema';
import type {
  AdminRepo,
  ProjectDetail,
  QuoteDetail,
  QuoteStatus,
  TeamMember,
} from '../admin/ports';
import { CodeTakenError, type QuoteStore } from '../quotes/ports';
import { phases, type Phase, type ProjectReader, type ProjectView } from '../tracking/ports';

export const demoCode = 'IND-7Q4K-2M9X';

type QuoteRow = Omit<QuoteDetail, 'projectId'>;
interface ProjectRow {
  id: string;
  quoteId: string | null;
  codeHash: string;
  name: string;
  currentPhase: Phase;
  progress: number;
  contactId: string | null;
  updatedAt: string;
  phases: ProjectDetail['phases'];
  updates: ProjectDetail['updates'];
  items: ProjectDetail['items'];
}

export type MemoryDb = QuoteStore & ProjectReader & AdminRepo;

export function createMemoryDb({
  hashCode,
  seedDemo,
}: {
  hashCode: (code: string) => string;
  seedDemo: boolean;
}): MemoryDb {
  const quotes: QuoteRow[] = [];
  const projects: ProjectRow[] = [];
  const team: TeamMember[] = [];
  let seq = 0;
  const id = (prefix: string) => `${prefix}-${++seq}`;
  const now = () => new Date(Date.now() + seq).toISOString();

  const project = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) throw new Error(`No existe el proyecto ${projectId}`);
    return found;
  };
  const touch = (p: ProjectRow) => (p.updatedAt = now());
  const freshPhases = (): ProjectRow['phases'] =>
    phases.map((phase, i) => ({
      phase,
      state: i === 0 ? 'active' : 'pending',
      startsOn: null,
      endsOn: null,
    }));

  const db: MemoryDb = {
    async create(quote: Quote, codeHash: string) {
      if (projects.some((p) => p.codeHash === codeHash)) throw new CodeTakenError();
      const quoteId = id('quote');
      quotes.unshift({
        id: quoteId,
        status: 'new',
        locale: quote.locale,
        name: quote.name,
        company: quote.company,
        email: quote.email,
        phone: quote.phone,
        projectTypes: [...quote.projectTypes],
        stage: quote.stage,
        problem: quote.problem,
        timeline: quote.timeline,
        budget: quote.budget,
        adminNotes: '',
        createdAt: now(),
      });
      const projectId = id('project');
      projects.unshift({
        id: projectId,
        quoteId,
        codeHash,
        name: quote.company || quote.name,
        currentPhase: 'quote_received',
        progress: 0,
        contactId: null,
        updatedAt: now(),
        phases: freshPhases(),
        updates: [],
        items: [],
      });
      return { quoteId, projectId };
    },

    async find(codeHash, locale): Promise<ProjectView | null> {
      const p = projects.find((row) => row.codeHash === codeHash);
      if (!p) return null;
      const contact = team.find((m) => m.id === p.contactId);
      return {
        name: p.name,
        currentPhase: p.currentPhase,
        progress: p.progress,
        updatedAt: p.updatedAt,
        phases: p.phases.map((ph) => ({ ...ph })),
        updates: [...p.updates]
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
          .map((u) => ({
            body: (locale === 'en' && u.bodyEn.trim()) || u.bodyEs,
            publishedAt: u.publishedAt,
          })),
        items: p.items.map((item) => ({
          kind: item.kind,
          title: item.title,
          url: item.kind === 'link' ? item.url! : `https://example.com/descarga/${item.id}`,
        })),
        contact: contact
          ? {
              name: contact.name,
              role: locale === 'en' ? contact.roleEn : contact.roleEs,
              email: contact.email,
            }
          : null,
      };
    },

    async listQuotes(status?: QuoteStatus) {
      return quotes
        .filter((q) => !status || q.status === status)
        .map(({ id, status, name, company, email, projectTypes, createdAt }) => ({
          id,
          status,
          name,
          company,
          email,
          projectTypes,
          createdAt,
        }));
    },
    async getQuote(quoteId) {
      const q = quotes.find((row) => row.id === quoteId);
      if (!q) return null;
      return { ...q, projectId: projects.find((p) => p.quoteId === quoteId)?.id ?? null };
    },
    async updateQuote(quoteId, patch) {
      const q = quotes.find((row) => row.id === quoteId);
      if (q) Object.assign(q, patch);
    },

    async listProjects() {
      return [...projects]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(({ id, name, currentPhase, progress, updatedAt }) => ({
          id,
          name,
          currentPhase,
          progress,
          updatedAt,
        }));
    },
    async getProject(projectId) {
      const p = projects.find((row) => row.id === projectId);
      if (!p) return null;
      const q = quotes.find((row) => row.id === p.quoteId);
      return {
        id: p.id,
        name: p.name,
        currentPhase: p.currentPhase,
        progress: p.progress,
        updatedAt: p.updatedAt,
        contactId: p.contactId,
        client: q ? { name: q.name, email: q.email, locale: q.locale } : null,
        phases: p.phases.map((ph) => ({ ...ph })),
        updates: [...p.updates].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
        items: p.items.map((i) => ({ ...i })),
      };
    },
    async updateProject(projectId, patch) {
      const p = project(projectId);
      Object.assign(p, patch);
      touch(p);
    },
    async updatePhase(projectId, phase, patch) {
      const p = project(projectId);
      const row = p.phases.find((ph) => ph.phase === phase);
      if (row) Object.assign(row, patch);
      touch(p);
    },
    async addUpdate(projectId, update) {
      const p = project(projectId);
      p.updates.push({ id: id('update'), ...update, publishedAt: now() });
      touch(p);
    },
    async deleteUpdate(projectId, updateId) {
      const p = project(projectId);
      p.updates = p.updates.filter((u) => u.id !== updateId);
      touch(p);
    },
    async addLink(projectId, link) {
      const p = project(projectId);
      p.items.push({
        id: id('item'),
        kind: 'link',
        title: link.title,
        url: link.url,
        storagePath: null,
      });
      touch(p);
    },
    async addFile(projectId, file) {
      const p = project(projectId);
      p.items.push({
        id: id('item'),
        kind: 'file',
        title: file.title,
        url: null,
        storagePath: `${projectId}/${file.name}`,
      });
      touch(p);
    },
    async deleteItem(projectId, itemId) {
      const p = project(projectId);
      p.items = p.items.filter((i) => i.id !== itemId);
      touch(p);
    },
    async setCodeHash(projectId, codeHash) {
      project(projectId).codeHash = codeHash;
    },

    async listTeam() {
      return [...team].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
    },
    async saveMember(memberId, member) {
      const existing = memberId ? team.find((m) => m.id === memberId) : undefined;
      if (existing) Object.assign(existing, member, { id: existing.id });
      else team.push({ ...member, id: id('member') });
    },
    async deleteMember(memberId) {
      const index = team.findIndex((m) => m.id === memberId);
      if (index >= 0) team.splice(index, 1);
      for (const p of projects) if (p.contactId === memberId) p.contactId = null;
    },
  };

  if (seedDemo) seed(db, projects, team, hashCode);
  return db;
}

// Proyecto de demostración avanzado (concepto propio «Norte», no un cliente) y el equipo real.
function seed(
  db: MemoryDb,
  projects: ProjectRow[],
  team: TeamMember[],
  hashCode: (code: string) => string,
) {
  const founders: [string, string, string][] = [
    ['Camilo Zuleta', 'Dirección general', 'Managing director'],
    ['Daniel Lopez', 'Dirección tecnológica', 'Technology director'],
    ['Edwin Burgos', 'Desarrollo full stack e IA', 'Full stack and AI development'],
    ['Fabian Azeñas', 'Desarrollo full stack, IA y marketing', 'Full stack, AI and marketing'],
  ];
  founders.forEach(([name, roleEs, roleEn], position) =>
    team.push({ id: `member-demo-${position}`, name, roleEs, roleEn, email: null, position }),
  );
  const current = phases.indexOf('development');
  projects.push({
    id: 'project-demo',
    quoteId: null,
    codeHash: hashCode(demoCode),
    name: 'Norte Viajes',
    currentPhase: 'development',
    progress: 52,
    contactId: 'member-demo-0',
    updatedAt: '2026-12-07T15:00:00Z',
    phases: phases.map((phase, i) => ({
      phase,
      state: i < current ? 'done' : i === current ? 'active' : 'pending',
      startsOn: i <= current ? `2026-11-${String(i * 7 + 2).padStart(2, '0')}` : null,
      endsOn: i < current ? `2026-11-${String(i * 7 + 8).padStart(2, '0')}` : null,
    })),
    updates: [
      {
        id: 'update-demo-1',
        bodyEs: 'Aprobaste el prototipo v2. Empezamos el desarrollo.',
        bodyEn: 'You approved prototype v2. Development has started.',
        publishedAt: '2026-12-02T12:00:00Z',
      },
      {
        id: 'update-demo-2',
        bodyEs:
          'Terminamos el calendario de salidas. Esta semana conectamos los cupos con la reserva.',
        bodyEn: 'The departure calendar is done. This week we connect seats to the booking flow.',
        publishedAt: '2026-12-07T15:00:00Z',
      },
    ],
    items: [
      {
        id: 'item-demo-1',
        kind: 'link',
        title: 'Prototipo navegable v2',
        url: 'https://example.com/prototipo',
        storagePath: null,
      },
      {
        id: 'item-demo-2',
        kind: 'file',
        title: 'Propuesta firmada',
        url: null,
        storagePath: 'demo/propuesta.pdf',
      },
    ],
  });
  void db;
}
