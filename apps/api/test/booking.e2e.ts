import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHarness, type Harness } from './harness';

let t: Harness;
beforeAll(async () => {
  t = await createHarness();
});
afterAll(() => t?.close());
const book = (
  u: Awaited<ReturnType<Harness['newUser']>>,
  startsAt: string,
  professionalId?: string | null,
) => u.post('/appointments', { serviceId: t.service.id, startsAt, professionalId });

describe('reserva', () => {
  it('ofrece huecos, reserva uno y deja de ofrecerlo junto con su margen', async () => {
    const day = t.weekday(0);
    expect(await t.slots(day, t.pro.id)).toEqual(
      expect.arrayContaining(['09:00', '13:15', '16:00', '19:15']),
    );
    const patient = await t.newUser('PATIENT');
    const res = await book(patient, t.at(day, '10:00'), t.pro.id).expect(201);
    expect(res.body).toMatchObject({
      status: 'CONFIRMED',
      priceCents: 3200,
      payment: { status: 'PENDING' },
      permissions: { canCancel: true },
    });
    const left = await t.slots(day, t.pro.id);
    // 45 min + 15 de margen: libre hasta empezar a las 9:00 y otra vez desde las 11:00.
    expect(left.filter((s) => s < '12:00')).toEqual(['09:00', '11:00', '11:15', '11:30', '11:45']);
  });

  it('rechaza horas fuera de la rejilla, del horario o en el descanso', async () => {
    const day = t.weekday(1);
    const patient = await t.newUser('PATIENT');
    for (const time of ['10:07', '08:00', '14:30', '13:30', '21:00'])
      expect((await book(patient, t.at(day, time), t.pro.id).expect(409)).body.code).toBe(
        'SLOT_TAKEN',
      );
  });

  it('aplica la antelación mínima y la ventana máxima a pacientes', async () => {
    const patient = await t.newUser('PATIENT');
    await book(patient, new Date(Date.now() + 90 * 86_400_000).toISOString(), t.pro.id).expect(409);
    await book(patient, new Date(Date.now() - 86_400_000).toISOString(), t.pro.id).expect(409);
  });

  it('limita las citas pendientes por paciente', async () => {
    const patient = await t.newUser('PATIENT');
    for (const i of [2, 3, 4]) await book(patient, t.at(t.weekday(i), '09:00')).expect(201);
    expect((await book(patient, t.at(t.weekday(5), '09:00')).expect(409)).body.code).toBe(
      'TOO_MANY_APPOINTMENTS',
    );
  });

  it('no deja a un paciente en dos sitios a la vez', async () => {
    const day = t.weekday(6);
    const patient = await t.newUser('PATIENT');
    await book(patient, t.at(day, '09:00'), t.pro.id).expect(201);
    expect((await book(patient, t.at(day, '09:15'), t.pro2.id).expect(409)).body.code).toBe(
      'PATIENT_BUSY',
    );
  });

  it('un paciente no puede reservar a nombre de otro', async () => {
    const [a, b] = await Promise.all([t.newUser('PATIENT'), t.newUser('PATIENT')]);
    const res = await a
      .post('/appointments', {
        serviceId: t.service.id,
        startsAt: t.at(t.weekday(7), '12:00'),
        patientId: b.patientId,
      })
      .expect(201);
    expect(res.body.patient.id).toBe(a.patientId);
  });
});

describe('peticiones simultáneas', () => {
  it('de 20 pacientes a por el mismo hueco, solo uno lo consigue', async () => {
    const startsAt = t.at(t.weekday(8), '10:00');
    const patients = await Promise.all(Array.from({ length: 20 }, () => t.newUser('PATIENT')));
    const results = await Promise.all(patients.map((p) => book(p, startsAt, t.pro.id)));
    expect(results.map((r) => r.status).sort()).toEqual([201, ...Array<number>(19).fill(409)]);
    expect(
      await t.prisma.appointment.count({
        where: { professionalId: t.pro.id, startsAt: new Date(startsAt) },
      }),
    ).toBe(1);
  });

  it('con huecos que se solapan sin coincidir tampoco hay dobles reservas', async () => {
    const day = t.weekday(9);
    const patients = await Promise.all(Array.from({ length: 12 }, () => t.newUser('PATIENT')));
    await Promise.all(
      patients.map((p, i) =>
        book(p, t.at(day, ['10:00', '10:15', '10:30', '10:45'][i % 4]!), t.pro.id),
      ),
    );
    const overlaps = await t.prisma.$queryRaw<unknown[]>`
      SELECT 1 FROM "Appointment" a JOIN "Appointment" b ON a.id < b.id AND a."professionalId" = b."professionalId"
      AND a.status <> 'CANCELLED' AND b.status <> 'CANCELLED' AND a."startsAt" < b."blockedUntil" AND b."startsAt" < a."blockedUntil"`;
    expect(overlaps).toHaveLength(0);
  });

  it('«primero disponible» reparte entre los profesionales libres y rechaza el resto', async () => {
    const startsAt = t.at(t.weekday(10), '10:00');
    const patients = await Promise.all(Array.from({ length: 6 }, () => t.newUser('PATIENT')));
    const results = await Promise.all(patients.map((p) => book(p, startsAt)));
    const ok = results.filter((r) => r.status === 201);
    expect(new Set(ok.map((r) => r.body.professional.id))).toEqual(new Set([t.pro.id, t.pro2.id]));
    expect(ok).toHaveLength(2);
  });

  it('un doble envío del mismo paciente crea una sola cita', async () => {
    const patient = await t.newUser('PATIENT');
    const startsAt = t.at(t.weekday(11), '10:00');
    const results = await Promise.all([1, 2, 3].map(() => book(patient, startsAt)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
  });

  it('bloquear la agenda y reservar a la vez nunca deja una cita dentro del bloqueo', async () => {
    const admin = await t.newUser('ADMIN');
    for (const time of ['09:00', '11:00', '16:00', '18:00']) {
      const patient = await t.newUser('PATIENT');
      const startsAt = t.at(t.weekday(12), time);
      const endsAt = new Date(Date.parse(startsAt) + 3_600_000).toISOString();
      const [b, x] = await Promise.all([
        book(patient, startsAt, t.pro.id),
        admin.post(`/professionals/${t.pro.id}/exceptions`, { startsAt, endsAt }),
      ]);
      expect([b.status, x.status].sort()).toEqual([201, 409]);
    }
  });

  it('dos citas que se intercambian el hueco a la vez no se bloquean entre sí', async () => {
    const day = t.weekday(13);
    const [a, b] = await Promise.all([t.newUser('PATIENT'), t.newUser('PATIENT')]);
    const [x, y] = await Promise.all([
      book(a, t.at(day, '09:00'), t.pro.id),
      book(b, t.at(day, '12:00'), t.pro2.id),
    ]);
    const moved = await Promise.all([
      a.post(`/appointments/${x.body.id}/reschedule`, {
        startsAt: t.at(day, '17:00'),
        professionalId: t.pro2.id,
      }),
      b.post(`/appointments/${y.body.id}/reschedule`, {
        startsAt: t.at(day, '17:00'),
        professionalId: t.pro.id,
      }),
    ]);
    expect(moved.map((r) => r.status)).toEqual([200, 200]);
  });

  it('la base de datos rechaza un solape aunque se escriba sin pasar por la API', async () => {
    const [a, b] = await Promise.all([t.newUser('PATIENT'), t.newUser('PATIENT')]);
    const start = new Date(Date.now() - 200 * 86_400_000);
    await t.insertAppointment(a.patientId, start);
    await expect(
      t.insertAppointment(b.patientId, new Date(start.getTime() + 50 * 60_000)),
    ).rejects.toThrow();
  });
});

describe('cambios y cancelaciones', () => {
  it('al cancelar libera el hueco y anula el recordatorio', async () => {
    const day = t.weekday(14);
    const patient = await t.newUser('PATIENT');
    const { body } = await book(patient, t.at(day, '10:00'), t.pro.id).expect(201);
    expect(
      await t.prisma.notification.count({
        where: { appointmentId: body.id, type: 'APPOINTMENT_REMINDER', status: 'PENDING' },
      }),
    ).toBe(2);
    const res = await patient
      .post(`/appointments/${body.id}/cancel`, { reason: 'Viaje' })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'CANCELLED',
      permissions: { canCancel: false, canReschedule: false },
    });
    expect(await t.slots(day, t.pro.id)).toContain('10:00');
    expect(
      await t.prisma.notification.count({
        where: { appointmentId: body.id, type: 'APPOINTMENT_REMINDER', status: 'PENDING' },
      }),
    ).toBe(0);
    await patient.post(`/appointments/${body.id}/cancel`).expect(409);
  });

  it('se puede mover a un hueco que pisa el suyo propio', async () => {
    const day = t.weekday(15);
    const patient = await t.newUser('PATIENT');
    const { body } = await book(patient, t.at(day, '10:00'), t.pro.id).expect(201);
    const free = await patient
      .get(
        `/appointments/availability?serviceId=${t.service.id}&professionalId=${t.pro.id}&from=${day}&to=${day}&excludeAppointmentId=${body.id}`,
      )
      .expect(200);
    expect(
      free.body.days[0].slots.map((s: { startsAt: string }) => Date.parse(s.startsAt)),
    ).toContain(Date.parse(t.at(day, '10:15')));
    const moved = await patient
      .post(`/appointments/${body.id}/reschedule`, { startsAt: t.at(day, '10:15') })
      .expect(200);
    expect(Date.parse(moved.body.startsAt)).toBe(Date.parse(t.at(day, '10:15')));
  });

  it('fuera de plazo el paciente no puede cancelar ni cambiar; recepción sí', async () => {
    const patient = await t.newUser('PATIENT');
    const desk = await t.newUser('RECEPTIONIST');
    const near = await t.insertAppointment(patient.patientId, new Date(Date.now() + 5 * 3_600_000));
    expect((await patient.post(`/appointments/${near.id}/cancel`).expect(409)).body.code).toBe(
      'NOT_ALLOWED',
    );
    await patient
      .post(`/appointments/${near.id}/reschedule`, { startsAt: t.at(t.weekday(16), '10:00') })
      .expect(409);
    await desk.post(`/appointments/${near.id}/cancel`).expect(200);
  });

  it('un cierre no se puede crear con citas dentro y, una vez creado, no ofrece huecos', async () => {
    const admin = await t.newUser('ADMIN');
    const patient = await t.newUser('PATIENT');
    const [busy, free] = [t.weekday(17), t.weekday(18)];
    await book(patient, t.at(busy, '10:00')).expect(201);
    expect(
      (
        await admin
          .post('/clinic/closures', { startDate: busy, endDate: busy, reason: 'Obras' })
          .expect(409)
      ).body.code,
    ).toBe('HAS_APPOINTMENTS');
    await admin
      .post('/clinic/closures', { startDate: free, endDate: free, reason: 'Festivo' })
      .expect(201);
    expect(await t.slots(free)).toEqual([]);
    await book(patient, t.at(free, '10:00')).expect(409);
  });
});
