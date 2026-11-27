import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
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
    await fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  it('se cierra y libera el scroll al pasar a ancho de escritorio', async () => {
    const viewport = stubViewport();
    render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Menú' }));

    viewport.widen();
    flushSync();

    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'false');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('lleva el foco al primer enlace y lo devuelve al botón al cerrar con Escape', async () => {
    stubViewport();
    render(MobileMenu, props);
    const toggle = screen.getByRole('button', { name: 'Menú' });
    await fireEvent.click(toggle);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Servicios' })).toHaveFocus());

    await fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(toggle).toHaveFocus());
  });

  it('vuelve inerte el resto de la página mientras está abierto', async () => {
    stubViewport();
    const main = document.body.appendChild(document.createElement('main'));
    render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
    expect(main.inert).toBe(true);

    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(main.inert).toBe(false);
    main.remove();
  });

  it('libera el scroll si se desmonta abierto', async () => {
    stubViewport();
    const { unmount } = render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
    unmount();
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('al cerrar restaura el overflow que tenía la página', async () => {
    stubViewport();
    document.documentElement.style.overflow = 'clip';
    render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.documentElement.style.overflow).toBe('clip');
  });

  it('al elegir un enlace se cierra y sincroniza aria-expanded y hidden', async () => {
    stubViewport();
    render(MobileMenu, props);
    await fireEvent.click(screen.getByRole('button', { name: 'Menú' }));
    await fireEvent.click(screen.getByRole('link', { name: 'Servicios' }));
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('mobile-menu')).toHaveAttribute('hidden');
  });

  it('mantiene un nombre fijo y anuncia el estado solo con aria-expanded', async () => {
    stubViewport();
    render(MobileMenu, props);
    const toggle = screen.getByRole('button', { name: 'Menú' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'true');
  });
});
