import type { NestExpressApplication } from '@nestjs/platform-express';
import { NestFactory } from '@nestjs/core';
import { hash } from '@node-rs/argon2';
import type { AvailabilityResponse, Role } from '@podocare/contracts';
import { DateTime } from 'luxon';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma.service';
import { setupApp } from '../src/setup';
import { ADMIN_URL, databaseName } from './env';

export const TZ = 'Europe/Madrid';
export const PASSWORD = 'contraseña-de-prueba';
const adminQuery = async (sql: string) => {
  const c = new Client({ connectionString: ADMIN_URL });
  await c.connect();
  try {
    await c.query(sql);
  } finally {
    await c.end();
  }
};
/** Lunes a viernes de 9 a 14 y de 16 a 20: el descanso es el hueco entre tramos. */
const hours = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startMinute: 540, endMinute: 840 },
  { weekday, startMinute: 960, endMinute: 1200 },
]);

export async function createHarness() {
  // Postgres no admite dos clonados simultáneos de la misma plantilla: el bloqueo los pone en fila.
  const c = new Client({ connectionString: ADMIN_URL });
  await c.connect();
  await c.query('SELECT pg_advisory_lock(727272)');
  await c.query(`CREATE DATABASE "${databaseName}" TEMPLATE podocare_test_template`);
  await c.end();

  const app = setupApp(
    await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error'] }),
  );
  await app.listen(0);
  const prisma = app.get(PrismaService);
  const http = () => request(app.getHttpServer());

  const clinic = await prisma.clinic.create({
    data: {
      slug: 'podocare',
      name: 'Clínica de prueba',
      address: 'C/ Prueba 1',
      city: 'Valencia',
      postalCode: '46000',
      phone: '960000000',
      email: 'c@example.test',
      maxAdvanceDays: 60,
      openingHours: { create: hours },
    },
  });
  const service = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      name: 'Quiropodia',
      description: '',
      durationMinutes: 45,
      bufferMinutes: 15,
      priceCents: 3200,
    },
  });
  const newProfessional = (firstName: string) =>
    prisma.professional.create({
      data: {
        clinicId: clinic.id,
        firstName,
        lastName: 'Prueba',
        title: 'Podología',
        workingHours: { create: hours },
        services: { create: { serviceId: service.id } },
      },
    });
  const pro = await newProfessional('Ana');
  const pro2 = await newProfessional('Berta');
  const passwordHash = await hash(PASSWORD);
  let n = 0;

  async function newUser(role: Role, professionalId?: string) {
    const email = `u${++n}@example.test`;
    const user = await prisma.user.create({
      data: {
        clinicId: clinic.id,
        email,
        passwordHash,
        role,
        firstName: `Nombre${n}`,
        lastName: 'Apellido',
        ...(role === 'PATIENT' && {
          patient: {
            create: {
              clinicId: clinic.id,
              firstName: `Nombre${n}`,
              lastName: 'Apellido',
              email,
              phone: '600000000',
            },
          },
        }),
        ...(professionalId && { professional: { connect: { id: professionalId } } }),
      },
      include: { patient: true },
    });
    const res = await http()
      .post('/api/v1/auth/login')
      .set('X-Client-Platform', 'mobile')
      .send({ email, password: PASSWORD })
      .expect(200);
    const token = res.body.accessToken as string;
    const call = (method: 'get' | 'post' | 'patch' | 'put' | 'delete', path: string) =>
      http()[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
    return {
      id: user.id,
      email,
      token,
      refreshToken: res.body.refreshToken as string,
      patientId: user.patient?.id ?? '',
      get: (p: string) => call('get', p),
      post: (p: string, body: object = {}) => call('post', p).send(body),
      patch: (p: string, body: object) => call('patch', p).send(body),
      put: (p: string, body: object) => call('put', p).send(body),
      del: (p: string) => call('delete', p),
    };
  }

  /** Fecha laborable a unos días vista. Cada prueba usa la suya para no estorbarse. */
  const weekday = (offset: number) => {
    let d = DateTime.now().setZone(TZ).plus({ days: 3 });
    for (let i = 0; ; d = d.plus({ days: 1 }))
      if (d.weekday <= 5 && i++ === offset) return d.toISODate()!;
  };
  const at = (date: string, time: string) =>
    DateTime.fromISO(`${date}T${time}`, { zone: TZ }).toUTC().toISO()!;
  const slots = async (date: string, professionalId?: string) => {
    const res = await http()
      .get('/api/v1/availability')
      .query({
        serviceId: service.id,
        from: date,
        to: date,
        ...(professionalId && { professionalId }),
      })
      .expect(200);
    return ((res.body as AvailabilityResponse).days[0]?.slots ?? []).map((s) =>
      DateTime.fromISO(s.startsAt, { zone: TZ }).toFormat('HH:mm'),
    );
  };
  /** Cita creada directamente en la base de datos, para situarla en el pasado o cerca de ahora. */
  const insertAppointment = (patientId: string, startsAt: Date, professionalId = pro.id) =>
    prisma.appointment.create({
      data: {
        clinicId: clinic.id,
        patientId,
        professionalId,
        serviceId: service.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 45 * 60_000),
        blockedUntil: new Date(startsAt.getTime() + 60 * 60_000),
        priceCents: 3200,
        durationMinutes: 45,
        payment: { create: { amountCents: 3200 } },
      },
    });
  const close = async () => {
    await app.close();
    await adminQuery(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
  };
  return {
    app,
    prisma,
    http,
    clinic,
    service,
    pro,
    pro2,
    newProfessional,
    newUser,
    weekday,
    at,
    slots,
    insertAppointment,
    close,
  };
}
export type Harness = Awaited<ReturnType<typeof createHarness>>;
