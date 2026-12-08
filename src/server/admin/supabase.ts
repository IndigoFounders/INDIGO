// Repositorio del panel sobre Supabase. Se usa con service_role solo después de que el servidor
// verificó que la sesión es de un admin (ver auth.ts y src/middleware.ts).
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Phase, PhaseState } from '../tracking/ports';
import type { AdminRepo, ProjectDetail, QuoteDetail, QuoteStatus, TeamMember } from './ports';

const BUCKET = 'project-files';

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Supabase: ${result.error.message}`);
  return result.data;
}

/** Nombre de archivo seguro para la ruta del bucket. */
export const safeFileName = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(-80) || 'archivo';

export function createSupabaseAdminRepo(db: SupabaseClient): AdminRepo {
  const touch = (projectId: string) =>
    db.from('projects').update({ updated_at: new Date().toISOString() }).eq('id', projectId);

  return {
    async listQuotes(status?: QuoteStatus) {
      let query = db
        .from('quotes')
        .select('id, status, name, company, email, project_types, created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      if (status) query = query.eq('status', status);
      const rows = check(await query) ?? [];
      return rows.map((q) => ({
        id: q.id,
        status: q.status,
        name: q.name,
        company: q.company,
        email: q.email,
        projectTypes: q.project_types,
        createdAt: q.created_at,
      }));
    },

    async getQuote(id) {
      const q = check(
        await db.from('quotes').select('*, projects (id)').eq('id', id).maybeSingle(),
      );
      if (!q) return null;
      const project = Array.isArray(q.projects) ? q.projects[0] : q.projects;
      return {
        id: q.id,
        status: q.status,
        locale: q.locale,
        name: q.name,
        company: q.company,
        email: q.email,
        phone: q.phone,
        projectTypes: q.project_types,
        stage: q.stage,
        problem: q.problem,
        timeline: q.timeline,
        budget: q.budget,
        adminNotes: q.admin_notes,
        createdAt: q.created_at,
        projectId: project?.id ?? null,
      } satisfies QuoteDetail;
    },

    async updateQuote(id, patch) {
      check(
        await db
          .from('quotes')
          .update({ status: patch.status, admin_notes: patch.adminNotes })
          .eq('id', id),
      );
    },

    async listProjects() {
      const rows =
        check(
          await db
            .from('projects')
            .select('id, name, current_phase, progress, updated_at')
            .order('updated_at', { ascending: false })
            .limit(200),
        ) ?? [];
      return rows.map((p) => ({
        id: p.id,
        name: p.name,
        currentPhase: p.current_phase,
        progress: p.progress,
        updatedAt: p.updated_at,
      }));
    },

    async getProject(id) {
      const p = check(
        await db
          .from('projects')
          .select(
            `id, name, current_phase, progress, updated_at, contact_id,
             quotes (name, email, locale),
             project_phases (phase, state, starts_on, ends_on),
             project_updates (id, body_es, body_en, published_at),
             project_items (id, kind, title, url, storage_path, position)`,
          )
          .eq('id', id)
          .maybeSingle(),
      );
      if (!p) return null;
      const order = [
        'quote_received',
        'proposal',
        'design',
        'development',
        'qa',
        'documentation',
        'delivered',
      ];
      const quote = Array.isArray(p.quotes) ? p.quotes[0] : p.quotes;
      return {
        id: p.id,
        name: p.name,
        currentPhase: p.current_phase,
        progress: p.progress,
        updatedAt: p.updated_at,
        contactId: p.contact_id,
        client: quote ? { name: quote.name, email: quote.email, locale: quote.locale } : null,
        phases: [...p.project_phases]
          .sort((a, b) => order.indexOf(a.phase) - order.indexOf(b.phase))
          .map((ph) => ({
            phase: ph.phase,
            state: ph.state,
            startsOn: ph.starts_on,
            endsOn: ph.ends_on,
          })),
        updates: [...p.project_updates]
          .sort((a, b) => b.published_at.localeCompare(a.published_at))
          .map((u) => ({
            id: u.id,
            bodyEs: u.body_es,
            bodyEn: u.body_en,
            publishedAt: u.published_at,
          })),
        items: [...p.project_items]
          .sort((a, b) => a.position - b.position)
          .map((i) => ({
            id: i.id,
            kind: i.kind,
            title: i.title,
            url: i.url,
            storagePath: i.storage_path,
          })),
      } satisfies ProjectDetail;
    },

    async updateProject(id, patch) {
      check(
        await db
          .from('projects')
          .update({
            name: patch.name,
            current_phase: patch.currentPhase,
            progress: patch.progress,
            contact_id: patch.contactId,
          })
          .eq('id', id),
      );
    },

    async updatePhase(
      projectId: string,
      phase: Phase,
      patch: { state: PhaseState; startsOn: string | null; endsOn: string | null },
    ) {
      check(
        await db.from('project_phases').upsert(
          {
            project_id: projectId,
            phase,
            state: patch.state,
            starts_on: patch.startsOn,
            ends_on: patch.endsOn,
          },
          { onConflict: 'project_id,phase' },
        ),
      );
      await touch(projectId);
    },

    async addUpdate(projectId, update) {
      check(
        await db
          .from('project_updates')
          .insert({ project_id: projectId, body_es: update.bodyEs, body_en: update.bodyEn }),
      );
      await touch(projectId);
    },

    async deleteUpdate(projectId, updateId) {
      check(
        await db.from('project_updates').delete().eq('id', updateId).eq('project_id', projectId),
      );
      await touch(projectId);
    },

    async addLink(projectId, link) {
      check(
        await db.from('project_items').insert({
          project_id: projectId,
          kind: 'link',
          title: link.title,
          url: link.url,
          position: Date.now() % 2e9,
        }),
      );
      await touch(projectId);
    },

    async addFile(projectId, file) {
      const path = `${projectId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      check(
        await db.storage.from(BUCKET).upload(path, file.data, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        }),
      );
      check(
        await db.from('project_items').insert({
          project_id: projectId,
          kind: 'file',
          title: file.title,
          storage_path: path,
          position: Date.now() % 2e9,
        }),
      );
      await touch(projectId);
    },

    async deleteItem(projectId, itemId) {
      const item = check(
        await db
          .from('project_items')
          .select('storage_path')
          .eq('id', itemId)
          .eq('project_id', projectId)
          .maybeSingle(),
      );
      if (item?.storage_path) await db.storage.from(BUCKET).remove([item.storage_path]);
      check(await db.from('project_items').delete().eq('id', itemId).eq('project_id', projectId));
      await touch(projectId);
    },

    async setCodeHash(projectId, codeHash) {
      check(await db.from('projects').update({ code_hash: codeHash }).eq('id', projectId));
    },

    async listTeam() {
      const rows =
        check(
          await db
            .from('team_members')
            .select('id, name, role_es, role_en, email, position')
            .order('position')
            .order('name'),
        ) ?? [];
      return rows.map((m): TeamMember => ({
        id: m.id,
        name: m.name,
        roleEs: m.role_es,
        roleEn: m.role_en,
        email: m.email,
        position: m.position,
      }));
    },

    async saveMember(id, m) {
      const row = {
        name: m.name,
        role_es: m.roleEs,
        role_en: m.roleEn,
        email: m.email,
        position: m.position,
      };
      check(
        id
          ? await db.from('team_members').update(row).eq('id', id)
          : await db.from('team_members').insert(row),
      );
    },

    async deleteMember(id) {
      check(await db.from('team_members').delete().eq('id', id));
    },
  };
}
