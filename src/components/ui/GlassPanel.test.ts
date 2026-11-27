import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import GlassPanel from './GlassPanel.svelte';

const content = createRawSnippet(() => ({ render: () => '<p>Contenido</p>' }));

describe('GlassPanel', () => {
  it('muestra su contenido', () => {
    render(GlassPanel, { children: content });
    expect(screen.getByText('Contenido')).toBeInTheDocument();
  });

  it('se inclina con el ángulo de la marca hacia el lado pedido', () => {
    const { container } = render(GlassPanel, { children: content, slant: 'right' });
    expect(container.querySelector('.glass')).toHaveAttribute('data-slant', 'right');
  });

  it('es recto por defecto', () => {
    const { container } = render(GlassPanel, { children: content });
    expect(container.querySelector('.glass')).toHaveAttribute('data-slant', 'none');
  });

  it('puede renderizarse como otra etiqueta semántica', () => {
    render(GlassPanel, { children: content, as: 'section', label: 'Servicios' });
    expect(screen.getByRole('region', { name: 'Servicios' })).toBeInTheDocument();
  });
});
