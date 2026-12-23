import type { Appointment } from '@podocare/contracts';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppointmentActions } from './AppointmentActions';

afterEach(cleanup);

const none: Appointment['permissions'] = {
  canCancel: false,
  canReschedule: false,
  canComplete: false,
  canMarkNoShow: false,
  canRecordPayment: false,
  canRefund: false,
};
const appointment = (permissions: Partial<Appointment['permissions']>): Appointment => ({
  id: 'a1',
  startsAt: '2026-01-15T08:00:00Z',
  endsAt: '2026-01-15T08:30:00Z',
  status: 'CONFIRMED',
  priceCents: 3500,
  durationMinutes: 30,
  service: { id: 's', name: 'Quiropodia', preparation: null },
  professional: {
    id: 'p',
    firstName: 'Marta',
    lastName: 'Ruiz',
    title: 'Podóloga',
    color: '#134B50',
  },
  patient: { id: 'c', firstName: 'Ana', lastName: 'López', phone: '600000000' },
  payment: { status: 'PENDING', amountCents: 3500, method: null, paidAt: null },
  cancelReason: null,
  cancelledAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  permissions: { ...none, ...permissions },
});
const handlers = () => ({
  onCancel: vi.fn(),
  onReschedule: vi.fn(),
  onComplete: vi.fn(),
  onNoShow: vi.fn(),
  onPayment: vi.fn(),
  onRefund: vi.fn(),
});
const names = () => screen.queryAllByRole('button').map((b) => b.textContent);

describe('AppointmentActions', () => {
  it('no ofrece nada sin permisos', () => {
    render(<AppointmentActions appointment={appointment({})} {...handlers()} />);
    expect(names()).toEqual([]);
  });

  it('muestra solo lo permitido (podología tras la hora de la cita)', () => {
    render(
      <AppointmentActions
        appointment={appointment({ canComplete: true, canMarkNoShow: true })}
        {...handlers()}
      />,
    );
    expect(names()).toEqual(['Marcar como completada', 'Marcar que no asistió']);
  });

  it('registra el pago con el método elegido', () => {
    const h = handlers();
    render(<AppointmentActions appointment={appointment({ canRecordPayment: true })} {...h} />);
    fireEvent.change(screen.getByLabelText('Método de pago'), { target: { value: 'BIZUM' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrar pago/ }));
    expect(h.onPayment).toHaveBeenCalledWith('BIZUM');
  });

  it('pide confirmación y envía el motivo al cancelar', () => {
    const h = handlers();
    render(<AppointmentActions appointment={appointment({ canCancel: true })} {...h} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cita' }));
    expect(h.onCancel).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Motivo/), { target: { value: 'Gripe' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));
    expect(h.onCancel).toHaveBeenCalledWith('Gripe');
  });
});
