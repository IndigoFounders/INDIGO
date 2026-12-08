// Lectura del proyecto en Supabase (con service_role, desde el servidor). Los archivos del bucket
// privado se entregan con enlaces firmados de 10 minutos; la ruta interna nunca sale del servidor.
import type { SupabaseClient } from '@supabase/supabase-js';
import { phases, type Phase, type PhaseState, type ProjectReader, type ProjectView } from './ports';

export const signedUrlSeconds = 600;

export interface ProjectRow {
  name: string;
  current_phase: Phase;
  progress: number;
  updated_at: string;
  project_phases: {
    phase: Phase;
    state: PhaseState;
    starts_on: string | null;
    ends_on: string | null;
  }[];
  project_updates: { body_es: string; body_en: string; published_at: string }[];
  project_items: {
    kind: 'link' | 'file';
    title: string;
    url: string | null;
    storage_path: string | null;
    position: number;
  }[];
  contact: { name: string; role_es: string; role_en: string; email: string | null } | null;
}

const columns = `name, current_phase, progress, updated_at,
  project_phases (phase, state, starts_on, ends_on),
  project_updates (body_es, body_en, published_at),
  project_items (kind, title, url, storage_path, position),
  contact:team_members (name, role_es, role_en, email)`;

export function toProjectView(
  row: ProjectRow,
  locale: 'es' | 'en',
  signed: Record<string, string>,
): ProjectView {
  return {
    name: row.name,
    currentPhase: row.current_phase,
    progress: row.progress,
    updatedAt: row.updated_at,
    phases: [...row.project_phases]
      .sort((a, b) => phases.indexOf(a.phase) - phases.indexOf(b.phase))
      .map((p) => ({ phase: p.phase, state: p.state, startsOn: p.starts_on, endsOn: p.ends_on })),
    updates: [...row.project_updates]
      .sort((a, b) => b.published_at.localeCompare(a.published_at))
      .map((u) => ({
        body: (locale === 'en' && u.body_en.trim()) || u.body_es,
        publishedAt: u.published_at,
      })),
    items: [...row.project_items]
      .sort((a, b) => a.position - b.position)
      .flatMap((item) => {
        const url = item.kind === 'link' ? item.url : signed[item.storage_path ?? ''];
        return url ? [{ kind: item.kind, title: item.title, url }] : [];
      }),
    contact: row.contact
      ? {
          name: row.contact.name,
          role: locale === 'en' ? row.contact.role_en : row.contact.role_es,
          email: row.contact.email,
        }
      : null,
  };
}

export function createSupabaseProjectReader(db: SupabaseClient): ProjectReader {
  return {
    async find(codeHash, locale) {
      const { data, error } = await db
        .from('projects')
        .select(columns)
        .eq('code_hash', codeHash)
        .maybeSingle();
      if (error) throw new Error(`Supabase: ${error.message}`);
      if (!data) return null;
      const row = data as unknown as ProjectRow;

      const paths = row.project_items.flatMap((i) =>
        i.kind === 'file' && i.storage_path ? [i.storage_path] : [],
      );
      const signed: Record<string, string> = {};
      if (paths.length) {
        const { data: urls, error: signError } = await db.storage
          .from('project-files')
          .createSignedUrls(paths, signedUrlSeconds);
        if (signError) console.error('No se pudieron firmar los archivos', signError);
        for (const u of urls ?? []) if (u.path && u.signedUrl) signed[u.path] = u.signedUrl;
      }
      return toProjectView(row, locale, signed);
    },
  };
}
