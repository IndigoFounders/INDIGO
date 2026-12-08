// Lector en memoria para `astro dev` y e2e: encuentra lo cotizado en el almacén de desarrollo y
// además un proyecto de demostración avanzado (código demoCode) para ver la pantalla completa.
import type { createMemoryQuoteStore } from '../quotes/doubles';
import { phases, type ProjectReader, type ProjectView } from './ports';

export const demoCode = 'IND-7Q4K-2M9X';

const demo = (locale: 'es' | 'en'): ProjectView => {
  const es = locale === 'es';
  const current = phases.indexOf('development');
  return {
    name: 'Norte Viajes',
    currentPhase: 'development',
    progress: 52,
    updatedAt: '2026-12-07T15:00:00Z',
    phases: phases.map((phase, i) => ({
      phase,
      state: i < current ? 'done' : i === current ? 'active' : 'pending',
      startsOn: i <= current ? `2026-1${i < 2 ? 1 : 2}-0${i + 1}` : null,
      endsOn: i < current ? `2026-1${i < 1 ? 1 : 2}-0${i + 2}` : null,
    })),
    updates: [
      {
        body: es
          ? 'Terminamos el calendario de salidas. Esta semana conectamos los cupos con la reserva.'
          : 'The departure calendar is done. This week we connect seats to the booking flow.',
        publishedAt: '2026-12-07T15:00:00Z',
      },
      {
        body: es
          ? 'Aprobaste el prototipo v2. Empezamos el desarrollo.'
          : 'You approved prototype v2. Development has started.',
        publishedAt: '2026-12-02T12:00:00Z',
      },
    ],
    items: [
      {
        kind: 'link',
        title: es ? 'Prototipo navegable v2' : 'Clickable prototype v2',
        url: 'https://example.com/prototipo',
      },
      {
        kind: 'file',
        title: es ? 'Propuesta firmada' : 'Signed proposal',
        url: 'https://example.com/propuesta.pdf',
      },
    ],
    contact: {
      name: 'Camilo Zuleta',
      role: es ? 'Dirección general' : 'Managing director',
      email: null,
    },
  };
};

export function createMemoryProjectReader(
  store: ReturnType<typeof createMemoryQuoteStore>,
  hashCode: (code: string) => string,
): ProjectReader {
  return {
    async find(codeHash, locale) {
      if (codeHash === hashCode(demoCode)) return demo(locale);
      const saved = store.saved.find((s) => s.codeHash === codeHash);
      if (!saved) return null;
      return {
        name: saved.quote.company || saved.quote.name,
        currentPhase: 'quote_received',
        progress: 0,
        updatedAt: new Date().toISOString(),
        phases: phases.map((phase, i) => ({
          phase,
          state: i === 0 ? 'active' : 'pending',
          startsOn: null,
          endsOn: null,
        })),
        updates: [],
        items: [],
        contact: null,
      };
    },
  };
}
