import { fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MobileMenu from './MobileMenu.svelte';

const props = {
  links: [{ label: 'Servicios', href: '#servicios' }],
  quote: { label: 'Cotizar', href: '/es/cotizar' },
  track: { label: 'Seguir', href: '/es/seguimiento' },
  labels: { menu: 'Menú', open: 'Abrir menú', close: 'Cerrar menú' },
};

// Simula el ancho de la ventana para el punto de corte del menú de escritorio.
function stubViewport() {
  let listener: ((e: { matches: boolean }) => void) | undefined;
  const mql = {
    matches: false,
    addEventListener: (_: string, fn: typeof listener) => (listener = fn),
    removeEventListener: () => (listener = undefined),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql),
  );
  return {
    widen: () => {
      mql.matches = true;
      listener?.({ matches: true });
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.style.overflow = '';
});

describe('MobileMenu', () => {
  it('bloquea el scroll mientras está abierto', async () => {
    stubViewport();
    render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('se cierra y libera el scroll al pasar a ancho de escritorio', async () => {
    const viewport = stubViewport();
    render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));

    viewport.widen();
    flushSync();

    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(document.documentElement.style.overflow).toBe('');
  });
});
