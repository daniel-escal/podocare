import type { Role } from '@podocare/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DispatcherService } from '../src/notifications/dispatcher.service';
import { EMAIL_PROVIDER, type EmailProvider } from '../src/notifications/providers';
import { createHarness, PASSWORD, type Harness } from './harness';

let t: Harness;
type User = Awaited<ReturnType<Harness['newUser']>>;
let users: Record<Role, User>;
beforeAll(async () => {
  t = await createHarness();
  users = {
    PATIENT: await t.newUser('PATIENT'),
    PODIATRIST: await t.newUser('PODIATRIST', t.pro.id),
    RECEPTIONIST: await t.newUser('RECEPTIONIST'),
    ADMIN: await t.newUser('ADMIN'),
  };
});
afterAll(() => t?.close());

describe('autenticación', () => {
  const register = {
    firstName: 'Eva',
    lastName: 'Gil',
    email: 'Eva@Example.test',
    phone: '+34 600 000 000',
    password: 'una-clave-larga',
    acceptTerms: true,
  };

  it('registra, normaliza el correo e impide duplicados', async () => {
    const res = await t.http().post('/api/v1/auth/register').send(register).expect(201);
    expect(res.body.user).toMatchObject({ role: 'PATIENT', email: 'eva@example.test' });
    expect(res.body.refreshToken).toBeUndefined();
    expect(res.headers['set-cookie']?.[0]).toMatch(/HttpOnly.*SameSite=Strict/);
    expect(
      (await t.http().post('/api/v1/auth/register').send(register).expect(409)).body.code,
    ).toBe('EMAIL_TAKEN');
  });
  it('no permite elegir rol al registrarse', async () => {
    const res = await t
      .http()
      .post('/api/v1/auth/register')
      .send({ ...register, email: 'x@example.test', role: 'ADMIN' })
      .expect(201);
    expect(res.body.user.role).toBe('PATIENT');
  });
  it('exige aceptar los términos y una contraseña larga', async () => {
    const res = await t
      .http()
      .post('/api/v1/auth/register')
      .send({ ...register, email: 'y@example.test', password: 'corta', acceptTerms: false })
      .expect(400);
    expect(res.body.issues.map((i: { path: string }) => i.path).sort()).toEqual([
      'acceptTerms',
      'password',
    ]);
  });
  it('responde igual a correo inexistente y a contraseña errónea', async () => {
    const a = await t
      .http()
      .post('/api/v1/auth/login')
      .send({ email: 'nadie@example.test', password: 'x' })
      .expect(401);
    const b = await t
      .http()
      .post('/api/v1/auth/login')
      .send({ email: users.PATIENT.email, password: 'x' })
      .expect(401);
    expect(a.body).toEqual(b.body);
  });
  it('rota el token y cierra la sesión si reaparece uno antiguo', async () => {
    const u = await t.newUser('PATIENT');
    const refresh = (refreshToken: string) =>
      t.http().post('/api/v1/auth/refresh').send({ refreshToken });
    const next = (await refresh(u.refreshToken).expect(200)).body.refreshToken as string;
    expect(next).not.toBe(u.refreshToken);
    await t.prisma.refreshToken.updateMany({
      where: { userId: u.id, usedAt: { not: null } },
      data: { usedAt: new Date(Date.now() - 60_000) },
    });
    await refresh(u.refreshToken).expect(401);
    await refresh(next).expect(401);
  });
  it('al salir da de baja el dispositivo, solo si es de esa cuenta', async () => {
    const [a, b] = await Promise.all([t.newUser('PATIENT'), t.newUser('PATIENT')]);
    const pushToken = 'ExponentPushToken[prueba]';
    await a.post('/notifications/push-tokens', { token: pushToken, platform: 'ios' }).expect(204);
    const logout = (refreshToken: string) =>
      t.http().post('/api/v1/auth/logout').send({ refreshToken, pushToken }).expect(204);
    await logout(b.refreshToken);
    expect(await t.prisma.pushToken.count({ where: { token: pushToken } })).toBe(1);
    await logout(a.refreshToken);
    expect(await t.prisma.pushToken.count({ where: { token: pushToken } })).toBe(0);
  });
  it('si el token llega en la cookie nunca lo devuelve en el cuerpo', async () => {
    const login = await t
      .http()
      .post('/api/v1/auth/login')
      .send({ email: users.PATIENT.email, password: PASSWORD })
      .expect(200);
    const cookie = login.headers['set-cookie']![0]!.split(';')[0]!;
    const res = await t
      .http()
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('X-Client-Platform', 'mobile')
      .send({})
      .expect(200);
    expect(res.body.refreshToken).toBeUndefined();
  });
  it('restablece la contraseña una sola vez y expulsa las sesiones abiertas', async () => {
    const u = await t.newUser('PATIENT');
    const sent: string[] = [];
    const provider = t.app.get<EmailProvider>(EMAIL_PROVIDER);
    const original = provider.send.bind(provider);
    provider.send = async (m) => {
      sent.push(m.text);
    };
    await t.http().post('/api/v1/auth/forgot-password').send({ email: u.email }).expect(204);
    await t
      .http()
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nadie@example.test' })
      .expect(204);
    provider.send = original;
    expect(sent).toHaveLength(1);
    const token = /token=([\w-]+)/.exec(sent[0]!)![1];
    await t
      .http()
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'otra-clave-larga' })
      .expect(204);
    await t
      .http()
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'otra-clave-larga' })
      .expect(400);
    await u.get('/auth/me').expect(401);
    await t
      .http()
      .post('/api/v1/auth/login')
      .send({ email: u.email, password: 'otra-clave-larga' })
      .expect(200);
  });
});

describe('límite de peticiones', () => {
  it('corta los intentos de acceso a partir del décimo en un minuto', async () => {
    process.env.THROTTLE_DISABLED = 'false';
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 11; i++)
        statuses.push(
          (
            await t
              .http()
              .post('/api/v1/auth/login')
              .send({ email: 'nadie@example.test', password: 'x' })
          ).status,
        );
      expect(statuses).toEqual([...Array<number>(10).fill(401), 429]);
    } finally {
      process.env.THROTTLE_DISABLED = 'true';
    }
  });
});

describe('permisos por rol', () => {
  const P = 'PATIENT',
    D = 'PODIATRIST',
    R = 'RECEPTIONIST',
    A = 'ADMIN';
  // Qué roles entran en cada ruta. 403 para el resto; sin sesión, 401.
  const matrix: ['get' | 'post' | 'patch' | 'put', string, Role[]][] = [
    ['get', '/appointments', [P, D, R, A]],
    ['get', '/patients', [D, R, A]],
    ['post', '/patients', [R, A]],
    ['get', '/patients/me/export', [P]],
    ['get', '/professionals/all', [R, A]],
    ['post', '/professionals', [A]],
    ['get', '/services/all', [R, A]],
    ['post', '/services', [A]],
    ['get', '/clinic/settings', [R, A]],
    ['patch', '/clinic/settings', [A]],
    ['put', '/clinic/opening-hours', [A]],
    ['get', '/clinic/audit-log', [A]],
    ['get', '/staff', [A]],
    ['post', '/staff', [A]],
    ['get', '/stats/overview?from=2026-01-01&to=2026-01-31', [A]],
    ['post', '/notifications/announcements', [A]],
  ];
  it.each(matrix)('%s %s', async (method, path, allowed) => {
    const call = (u: User) => (method === 'get' ? u.get(path) : u[method](path, { invalido: 1 }));
    for (const role of [P, D, R, A] as Role[]) {
      const { status } = await call(users[role]);
      if (allowed.includes(role)) expect([200, 201, 400]).toContain(status);
      else expect(status).toBe(403);
    }
    await t.http()[method](`/api/v1${path}`).expect(401);
  });

  it('un paciente no ve ni toca citas ajenas', async () => {
    const other = await t.newUser('PATIENT');
    const mine = await t.insertAppointment(
      users.PATIENT.patientId,
      new Date(Date.now() + 30 * 86_400_000),
    );
    await other.get(`/appointments/${mine.id}`).expect(404);
    await other.post(`/appointments/${mine.id}/cancel`).expect(404);
    expect(
      (await other.get(`/appointments?patientId=${users.PATIENT.patientId}`).expect(200)).body
        .total,
    ).toBe(0);
  });

  it('podología solo ve su agenda y sus pacientes, sin notas administrativas', async () => {
    const seen = await t.newUser('PATIENT');
    const unseen = await t.newUser('PATIENT');
    await t.prisma.patient.update({
      where: { id: seen.patientId },
      data: { adminNotes: 'Nota interna' },
    });
    const own = await t.insertAppointment(seen.patientId, new Date(Date.now() - 3 * 86_400_000));
    const foreign = await t.insertAppointment(
      unseen.patientId,
      new Date(Date.now() - 3 * 86_400_000),
      t.pro2.id,
    );
    const doctor = users.PODIATRIST;
    expect(
      (await doctor.get(`/patients/${seen.patientId}`).expect(200)).body.adminNotes,
    ).toBeNull();
    expect(
      (await users.RECEPTIONIST.get(`/patients/${seen.patientId}`).expect(200)).body.adminNotes,
    ).toBe('Nota interna');
    await doctor.get(`/patients/${unseen.patientId}`).expect(404);
    await doctor.post(`/appointments/${foreign.id}/complete`).expect(404);
    expect((await doctor.post(`/appointments/${own.id}/complete`).expect(200)).body.status).toBe(
      'COMPLETED',
    );
    await doctor.post(`/appointments/${own.id}/payment`, { method: 'CASH' }).expect(403);
    expect(
      (
        await users.RECEPTIONIST.post(`/appointments/${own.id}/payment`, { method: 'CASH' }).expect(
          200,
        )
      ).body.payment.status,
    ).toBe('PAID');
    await users.RECEPTIONIST.post(`/appointments/${own.id}/payment`, { method: 'CASH' }).expect(
      409,
    );
    await doctor.post(`/appointments/${own.id}/refund`).expect(403);
    expect(
      (await users.RECEPTIONIST.post(`/appointments/${own.id}/refund`).expect(200)).body.payment
        .status,
    ).toBe('REFUNDED');
    await users.RECEPTIONIST.post(`/appointments/${own.id}/refund`).expect(409);
  });

  it('podología no bloquea agendas ajenas ni la suya sin permiso', async () => {
    const body = { startsAt: t.at(t.weekday(20), '09:00'), endsAt: t.at(t.weekday(20), '10:00') };
    await users.PODIATRIST.post(`/professionals/${t.pro2.id}/exceptions`, body).expect(403);
    await users.PODIATRIST.post(`/professionals/${t.pro.id}/exceptions`, body).expect(201);
    await t.prisma.professional.update({
      where: { id: t.pro.id },
      data: { canManageAvailability: false },
    });
    await users.PODIATRIST.post(`/professionals/${t.pro.id}/exceptions`, body).expect(403);
    await t.prisma.professional.update({
      where: { id: t.pro.id },
      data: { canManageAvailability: true },
    });
  });

  it('desactivar una cuenta la expulsa al momento y nadie se quita su propio acceso', async () => {
    const desk = await t.newUser('RECEPTIONIST');
    await users.ADMIN.patch(`/staff/${desk.id}`, { isActive: false }).expect(200);
    await desk.get('/patients').expect(401);
    await users.ADMIN.patch(`/staff/${users.ADMIN.id}`, { role: 'RECEPTIONIST' }).expect(400);
  });
});

describe('privacidad y avisos', () => {
  it('borrar la cuenta cancela lo pendiente y anonimiza la ficha', async () => {
    const u = await t.newUser('PATIENT');
    const next = await t.insertAppointment(u.patientId, new Date(Date.now() + 40 * 86_400_000));
    await u.post('/auth/delete-account', { password: 'mal' }).expect(400);
    await u.post('/auth/delete-account', { password: PASSWORD }).expect(204);
    expect(await t.prisma.user.findUnique({ where: { id: u.id } })).toBeNull();
    expect(await t.prisma.patient.findUnique({ where: { id: u.patientId } })).toMatchObject({
      firstName: 'Paciente',
      email: null,
      phone: '',
      userId: null,
    });
    expect((await t.prisma.appointment.findUniqueOrThrow({ where: { id: next.id } })).status).toBe(
      'CANCELLED',
    );
  });

  it('dos procesos de envío a la vez entregan cada correo una sola vez', async () => {
    const provider = t.app.get<EmailProvider>(EMAIL_PROVIDER);
    const sent: string[] = [];
    provider.send = async (m) => {
      sent.push(m.text);
    };
    await t.prisma.notification.updateMany({
      where: { status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
    const u = await t.newUser('PATIENT');
    await u
      .post('/appointments', { serviceId: t.service.id, startsAt: t.at(t.weekday(22), '10:00') })
      .expect(201);
    const dispatcher = t.app.get(DispatcherService);
    await Promise.all([
      dispatcher.dispatchBatch(),
      dispatcher.dispatchBatch(),
      dispatcher.dispatchBatch(),
    ]);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain('Quiropodia');
  });

  it('reintenta un envío fallido y lo da por perdido al quinto', async () => {
    const provider = t.app.get<EmailProvider>(EMAIL_PROVIDER);
    provider.send = async () => {
      throw new Error('SMTP caído');
    };
    const n = await t.prisma.notification.create({
      data: {
        clinicId: t.clinic.id,
        channel: 'EMAIL',
        type: 'ANNOUNCEMENT',
        title: 'x',
        body: 'x',
        recipient: 'a@example.test',
      },
    });
    for (let i = 1; i <= 5; i++) {
      await t.prisma.notification.update({
        where: { id: n.id },
        data: { scheduledFor: new Date(0) },
      });
      await t.app.get(DispatcherService).dispatchBatch();
      expect(await t.prisma.notification.findUniqueOrThrow({ where: { id: n.id } })).toMatchObject({
        attempts: i,
        status: i < 5 ? 'PENDING' : 'FAILED',
      });
    }
  });

  it('las estadísticas cuadran con las citas', async () => {
    const p = await t.newUser('PATIENT');
    const mk = async (h: number, status: 'COMPLETED' | 'CANCELLED' | 'NO_SHOW') => {
      const a = await t.insertAppointment(p.patientId, new Date(Date.UTC(2025, 2, 10, h)));
      await t.prisma.appointment.update({ where: { id: a.id }, data: { status } });
    };
    await mk(8, 'COMPLETED');
    await mk(10, 'COMPLETED');
    await mk(12, 'CANCELLED');
    await mk(14, 'NO_SHOW');
    const { body } = await users.ADMIN.get('/stats/overview?from=2025-03-01&to=2025-03-31').expect(
      200,
    );
    expect(body.range).toMatchObject({
      appointments: 4,
      completed: 2,
      cancelled: 1,
      noShow: 1,
      cancellationRate: 0.25,
      noShowRate: 0.333,
      estimatedRevenueCents: 6400,
    });
    expect(body.daily).toHaveLength(31);
    expect(body.daily[9]).toEqual({
      date: '2025-03-10',
      appointments: 3,
      cancelled: 1,
      revenueCents: 6400,
    });
  });
});
