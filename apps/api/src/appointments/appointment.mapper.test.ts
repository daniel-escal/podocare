import type { AppointmentStatus, Role } from '@podocare/contracts';
import { describe, expect, it } from 'vitest';
import { appointmentPermissions } from './appointment.mapper';

const NOW = Date.UTC(2026, 5, 10, 12);
const check = (
  role: Role,
  status: AppointmentStatus,
  hours: number,
  extra: { own?: boolean; paid?: boolean } = {},
) =>
  appointmentPermissions(
    {
      status,
      startsAt: new Date(NOW + hours * 3_600_000),
      patientId: 'p',
      professionalId: 'd',
      payment: { status: extra.paid ? 'PAID' : 'PENDING' },
      clinic: { cancellationNoticeHours: 24, rescheduleNoticeHours: 48 },
    },
    {
      role,
      patientId: extra.own === false ? 'x' : 'p',
      professionalId: extra.own === false ? 'x' : 'd',
    },
    NOW,
  );

describe('appointmentPermissions', () => {
  it('aplica por separado los plazos de cancelación y cambio, límite incluido', () => {
    expect(check('PATIENT', 'CONFIRMED', 24)).toMatchObject({
      canCancel: true,
      canReschedule: false,
    });
    expect(check('PATIENT', 'CONFIRMED', 23.9).canCancel).toBe(false);
    expect(check('PATIENT', 'CONFIRMED', 48).canReschedule).toBe(true);
  });
  it('recepción no está sujeta a los plazos', () => {
    expect(check('RECEPTIONIST', 'CONFIRMED', 1)).toMatchObject({
      canCancel: true,
      canReschedule: true,
      canRecordPayment: true,
    });
  });
  it('podología solo cierra sus propias citas ya empezadas', () => {
    expect(check('PODIATRIST', 'CONFIRMED', -1)).toMatchObject({
      canComplete: true,
      canMarkNoShow: true,
      canCancel: false,
      canRecordPayment: false,
    });
    expect(check('PODIATRIST', 'CONFIRMED', 1).canComplete).toBe(false);
    expect(check('PODIATRIST', 'CONFIRMED', -1, { own: false }).canComplete).toBe(false);
  });
  it('una cita pagada no puede pasar a «no asistió» ni cobrarse dos veces', () => {
    expect(check('ADMIN', 'COMPLETED', -1, { paid: true })).toMatchObject({
      canMarkNoShow: false,
      canRecordPayment: false,
    });
  });
  it('una cita cancelada no admite nada', () => {
    expect(Object.values(check('ADMIN', 'CANCELLED', -1)).some(Boolean)).toBe(false);
  });
});
