import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LanguageSwitch from './LanguageSwitch.svelte';

describe('LanguageSwitch', () => {
  it('marca el idioma actual y enlaza al otro conservando la ruta', () => {
    render(LanguageSwitch, { locale: 'es', path: '/cotizar' });

    const current = screen.getByRole('link', { name: 'ES' });
    expect(current).toHaveAttribute('aria-current', 'true');
    expect(current).toHaveAttribute('href', '/es/cotizar');

    const other = screen.getByRole('link', { name: 'EN' });
    expect(other).not.toHaveAttribute('aria-current');
    expect(other).toHaveAttribute('href', '/en/cotizar');
    expect(other).toHaveAttribute('hreflang', 'en');
  });

  it('tiene un nombre accesible en el idioma de la página', () => {
    render(LanguageSwitch, { locale: 'en', path: '/' });
    expect(screen.getByRole('navigation', { name: 'Language' })).toBeInTheDocument();
  });
});

describe('LanguageSwitch perilla', () => {
  it('la perilla se coloca bajo el idioma actual', () => {
    const { container, unmount } = render(LanguageSwitch, { locale: 'es', path: '/' });
    expect(container.querySelector<HTMLElement>('.knob')!.style.getPropertyValue('--i')).toBe('0');
    unmount();
    const en = render(LanguageSwitch, { locale: 'en', path: '/' });
    expect(en.container.querySelector<HTMLElement>('.knob')!.style.getPropertyValue('--i')).toBe(
      '1',
    );
  });
});
