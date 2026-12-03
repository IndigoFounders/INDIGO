import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import Button from './Button.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('Button', () => {
  it('sin href es un botón que dispara onclick', async () => {
    const onclick = vi.fn();
    render(Button, { children: text('Enviar'), onclick });
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onclick).toHaveBeenCalledOnce();
  });

  it('es de tipo button por defecto para no enviar formularios sin querer', () => {
    render(Button, { children: text('Siguiente') });
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('con href es un enlace', () => {
    render(Button, { children: text('Cotizar'), href: '/es/cotizar' });
    expect(screen.getByRole('link', { name: 'Cotizar' })).toHaveAttribute('href', '/es/cotizar');
  });

  it('es primario por defecto y acepta la variante fantasma', () => {
    const { unmount } = render(Button, { children: text('A') });
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', 'primary');
    unmount();
    render(Button, { children: text('B'), variant: 'ghost' });
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', 'ghost');
  });

  it('deshabilitado no dispara onclick', async () => {
    const onclick = vi.fn();
    render(Button, { children: text('Enviar'), onclick, disabled: true });
    await userEvent.click(screen.getByRole('button'));
    expect(onclick).not.toHaveBeenCalled();
  });
});

describe('Button índigo', () => {
  it('acepta la variante índigo para el segundo camino del sitio', () => {
    render(Button, {
      children: text('Seguir mi proyecto'),
      href: '/es/seguimiento',
      variant: 'indigo',
    });
    expect(screen.getByRole('link', { name: 'Seguir mi proyecto' })).toHaveAttribute(
      'data-variant',
      'indigo',
    );
  });
});

describe('Button tamaño', () => {
  it('es mediano por defecto y acepta el tamaño grande del hero', () => {
    const { unmount } = render(Button, { children: text('A') });
    expect(screen.getByRole('button')).toHaveAttribute('data-size', 'md');
    unmount();
    render(Button, { children: text('B'), href: '/x', size: 'lg' });
    expect(screen.getByRole('link')).toHaveAttribute('data-size', 'lg');
  });
});
