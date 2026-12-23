import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { WeeklyHoursEditor } from './WeeklyHoursEditor';

afterEach(cleanup);
const range = { weekday: 1, startMinute: 540, endMinute: 840 };
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Guardar horario' }));
const setTime = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('WeeklyHoursEditor', () => {
  it('guarda los tramos en minutos desde medianoche', () => {
    const onSave = vi.fn();
    render(<WeeklyHoursEditor initial={[range]} onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Añadir tramo el lunes' }));
    save();
    expect(onSave).toHaveBeenCalledWith([range, { weekday: 1, startMinute: 960, endMinute: 1200 }]);
  });

  it('no guarda si dos tramos se solapan y lo explica', () => {
    const onSave = vi.fn();
    render(<WeeklyHoursEditor initial={[range]} onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Añadir tramo el lunes' }));
    setTime('Lunes, tramo 2: inicio', '13:00');
    save();
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Este tramo se solapa con otro')).toBeInTheDocument();
  });

  it('no guarda si el fin es anterior al inicio', () => {
    const onSave = vi.fn();
    render(<WeeklyHoursEditor initial={[range]} onSave={onSave} />);
    setTime('Lunes, tramo 1: fin', '08:00');
    save();
    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText('La hora de fin debe ser posterior a la de inicio'),
    ).toBeInTheDocument();
  });

  it('permite dejar un día cerrado y copiar el lunes', () => {
    const onSave = vi.fn();
    render(<WeeklyHoursEditor initial={[range]} onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar el lunes a martes-viernes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar el tramo 1 del lunes' }));
    save();
    expect(onSave.mock.calls[0]?.[0]).toHaveLength(4);
  });
});
