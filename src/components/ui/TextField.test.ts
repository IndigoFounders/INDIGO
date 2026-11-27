import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import TextField from './TextField.svelte';

describe('TextField', () => {
  it('asocia la etiqueta con el campo', () => {
    render(TextField, { label: 'Correo', name: 'email', type: 'email' });
    expect(screen.getByLabelText('Correo')).toHaveAttribute('type', 'email');
  });

  it('describe el campo con la ayuda', () => {
    render(TextField, { label: 'Teléfono', name: 'phone', hint: 'Opcional, con código de país' });
    expect(screen.getByLabelText('Teléfono')).toHaveAccessibleDescription(
      'Opcional, con código de país',
    );
  });

  it('marca el error para lectores de pantalla', () => {
    render(TextField, { label: 'Nombre', name: 'name', error: 'Escribe tu nombre' });
    const input = screen.getByLabelText('Nombre');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Escribe tu nombre');
    expect(screen.getByText('Escribe tu nombre')).toHaveAttribute('role', 'alert');
  });

  it('sin error no está inválido', () => {
    render(TextField, { label: 'Nombre', name: 'name' });
    expect(screen.getByLabelText('Nombre')).not.toHaveAttribute('aria-invalid');
  });

  it('puede ser un área de texto de varias líneas', async () => {
    render(TextField, { label: 'Tu idea', name: 'problem', multiline: true });
    const area = screen.getByLabelText('Tu idea');
    expect(area.tagName).toBe('TEXTAREA');
    await userEvent.type(area, 'Línea 1{enter}Línea 2');
    expect(area).toHaveValue('Línea 1\nLínea 2');
  });

  it('indica los campos obligatorios', () => {
    render(TextField, { label: 'Correo', name: 'email', required: true });
    expect(screen.getByLabelText(/Correo/)).toBeRequired();
  });
});
