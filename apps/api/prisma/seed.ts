/* Datos de demostración. Todas las personas, correos y teléfonos son inventados. */
import { config as loadEnv } from 'dotenv';
import { hash } from '@node-rs/argon2';
import { randomBytes } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type AppointmentStatus,
  type Prisma,
  type Professional,
} from '../src/generated/prisma/client';
import { computeSlots, localDate, type Interval } from '../src/scheduling/schedule';

loadEnv({ path: ['../../.env'], quiet: true });
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true')
  throw new Error('No se cargan datos de demostración en producción');
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export const DEMO_PASSWORD = 'PodoCare-demo-2026';
/** En la demo pública nadie entra con las cuentas de ejemplo: verían lo que escriben otras visitas. */
const isPublicDemo = process.env.DEMO_MODE === 'true';
const DAY = 86_400_000;
let state = 20261;
const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(random() * xs.length)]!;
const h = (time: string) => {
  const [a, b] = time.split(':').map(Number);
  return a! * 60 + b!;
};
const week = (days: number[], ...ranges: [string, string][]) =>
  days.flatMap((weekday) =>
    ranges.map(([a, b]) => ({ weekday, startMinute: h(a), endMinute: h(b) })),
  );

async function main() {
  const existing = await prisma.clinic.count();
  if (existing && !process.argv.includes('--reset')) {
    console.log(
      'Ya hay datos. Usa «npm run db:seed -- --reset» para borrarlos y volver a empezar.',
    );
    return;
  }
  if (existing) await prisma.$executeRawUnsafe('TRUNCATE "Clinic" CASCADE');

  const now = Date.now();
  const timezone = 'Europe/Madrid';
  const year = Number(localDate(now, timezone).slice(0, 4));
  const closures = [year, year + 1].flatMap((y) => [
    { startDate: `${y}-01-01`, endDate: `${y}-01-01`, reason: 'Año Nuevo' },
    { startDate: `${y}-01-06`, endDate: `${y}-01-06`, reason: 'Reyes' },
    { startDate: `${y}-10-09`, endDate: `${y}-10-09`, reason: 'Día de la Comunitat Valenciana' },
    { startDate: `${y}-10-12`, endDate: `${y}-10-12`, reason: 'Fiesta Nacional' },
    { startDate: `${y}-12-08`, endDate: `${y}-12-08`, reason: 'Inmaculada Concepción' },
    { startDate: `${y}-12-25`, endDate: `${y}-12-25`, reason: 'Navidad' },
  ]);
  const openingHours = [
    ...week([1, 2, 3, 4, 5], ['09:00', '14:00'], ['16:00', '20:00']),
    ...week([6], ['09:30', '13:30']),
  ];
  const clinic = await prisma.clinic.create({
    data: {
      slug: 'podocare',
      name: 'Clínica PodoCare',
      timezone,
      address: 'Calle de la Demostración, 12',
      city: 'Valencia',
      postalCode: '46000',
      phone: '960 000 000',
      email: 'hola@podocare.test',
      openingHours: { create: openingHours },
      closures: {
        create: closures.map((c) => ({
          ...c,
          startDate: new Date(c.startDate),
          endDate: new Date(c.endDate),
        })),
      },
    },
  });
  const clinicId = clinic.id;
  const passwordHash = await hash(
    isPublicDemo ? randomBytes(32).toString('base64url') : DEMO_PASSWORD,
  );
  const staff = { clinicId, passwordHash };
  await prisma.user.create({
    data: {
      ...staff,
      email: 'admin@podocare.test',
      role: 'ADMIN',
      firstName: 'Elena',
      lastName: 'Soriano',
    },
  });
  await prisma.user.create({
    data: {
      ...staff,
      email: 'recepcion@podocare.test',
      role: 'RECEPTIONIST',
      firstName: 'Nuria',
      lastName: 'Campos',
    },
  });

  const services = await Promise.all(
    [
      {
        name: 'Consulta de podología general',
        durationMinutes: 30,
        bufferMinutes: 5,
        priceCents: 3500,
        description: 'Primera valoración o revisión de cualquier molestia en los pies.',
      },
      {
        name: 'Quiropodia',
        durationMinutes: 45,
        bufferMinutes: 10,
        priceCents: 3200,
        description: 'Cuidado completo de uñas, durezas y callosidades.',
        preparation: 'Ven sin esmalte en las uñas.',
      },
      {
        name: 'Estudio biomecánico',
        durationMinutes: 60,
        bufferMinutes: 10,
        priceCents: 7500,
        description: 'Análisis de la pisada y la marcha para valorar plantillas.',
        preparation:
          'Trae tu calzado habitual, el deportivo si lo usas, y ropa cómoda por encima de la rodilla.',
      },
      {
        name: 'Tratamiento de uñas',
        durationMinutes: 30,
        bufferMinutes: 10,
        priceCents: 4000,
        description: 'Uñas encarnadas, engrosadas o con hongos.',
        preparation: 'Ven sin esmalte en las uñas.',
      },
      {
        name: 'Tratamiento de papilomas',
        durationMinutes: 20,
        bufferMinutes: 10,
        priceCents: 4500,
        description: 'Sesión de tratamiento y seguimiento de papilomas plantares.',
      },
      {
        name: 'Podología deportiva',
        durationMinutes: 45,
        bufferMinutes: 5,
        priceCents: 5500,
        description: 'Prevención y tratamiento de lesiones relacionadas con el deporte.',
        preparation: 'Trae las zapatillas con las que entrenas.',
      },
    ].map((s) => prisma.service.create({ data: { ...s, clinicId } })),
  );
  const [general, quiropodia, estudio, unas, papilomas, deportiva] = services as [
    (typeof services)[0],
    ...typeof services,
  ] & { 5: (typeof services)[0] };

  const team = [
    {
      firstName: 'Marta',
      lastName: 'Vidal',
      title: 'Podóloga · Quiropodia y uñas',
      color: '#134B50',
      bio: 'Quince años dedicada al cuidado integral del pie.',
      services: [general, quiropodia, unas, papilomas],
      hours: week([1, 2, 3, 4, 5], ['09:00', '14:00'], ['16:00', '19:00']),
      email: 'marta@podocare.test',
    },
    {
      firstName: 'Álvaro',
      lastName: 'Ferrer',
      title: 'Podólogo · Biomecánica y deporte',
      color: '#A65A2E',
      bio: 'Especialista en pisada, plantillas y lesiones de corredores.',
      services: [general, estudio, deportiva],
      hours: [
        ...week([1, 3, 5], ['09:30', '14:00'], ['16:00', '20:00']),
        ...week([6], ['09:30', '13:30']),
      ],
      email: 'alvaro@podocare.test',
    },
    {
      firstName: 'Lucía',
      lastName: 'Peris',
      title: 'Podóloga · Consulta general',
      color: '#5B4B8A',
      bio: 'Atención a personas mayores y pie de riesgo.',
      services: [general, quiropodia, unas, papilomas, deportiva],
      hours: week([2, 4], ['09:00', '14:00'], ['16:00', '20:00']),
      email: 'lucia@podocare.test',
    },
  ];
  const professionals: {
    row: Professional;
    offered: typeof services;
    hours: ReturnType<typeof week>;
    busy: Interval[];
  }[] = [];
  for (const [i, { services: offered, hours, email, ...p }] of team.entries()) {
    const user = await prisma.user.create({
      data: { ...staff, email, role: 'PODIATRIST', firstName: p.firstName, lastName: p.lastName },
    });
    const row = await prisma.professional.create({
      data: {
        ...p,
        clinicId,
        userId: user.id,
        licenseNumber: `DEMO-${100 + i}`,
        canManageAvailability: i !== 2,
        workingHours: { create: hours },
        services: { create: offered.map((s) => ({ serviceId: s!.id })) },
      },
    });
    professionals.push({ row, offered: offered as typeof services, hours, busy: [] as Interval[] });
  }

  const first = [
    'Carmen',
    'Javier',
    'Lola',
    'Andrés',
    'Pilar',
    'Hugo',
    'Inés',
    'Tomás',
    'Rosa',
    'Iván',
    'Amparo',
    'Diego',
    'Noelia',
    'Vicente',
    'Sara',
    'Rubén',
  ];
  const last = [
    'Navarro',
    'Ibáñez',
    'Moreno',
    'Segura',
    'Blasco',
    'Roig',
    'Castells',
    'Marín',
    'Ortega',
    'Llorens',
    'Cano',
    'Benítez',
  ];
  const demoUser = await prisma.user.create({
    data: {
      ...staff,
      email: 'paciente@podocare.test',
      role: 'PATIENT',
      firstName: 'Clara',
      lastName: 'Montes',
      termsAcceptedAt: new Date(now - 120 * DAY),
    },
  });
  const demo = await prisma.patient.create({
    data: {
      clinicId,
      userId: demoUser.id,
      firstName: 'Clara',
      lastName: 'Montes',
      email: 'paciente@podocare.test',
      phone: '600 000 001',
      createdAt: new Date(now - 120 * DAY),
    },
  });
  await prisma.patient.createMany({
    data: Array.from({ length: 95 }, (_, i) => {
      const firstName = first[i % first.length]!;
      const lastName = `${last[(i * 5) % last.length]} ${last[(i * 7 + 3 + Math.floor(i / 48) * 5) % last.length]}`;
      return {
        clinicId,
        firstName,
        lastName,
        phone: `600 000 ${String(100 + i)}`,
        email: i % 4 ? `paciente${i}@example.test` : null,
        adminNotes: i % 11 === 0 ? 'Prefiere que le llamen por la tarde.' : null,
        createdAt: new Date(now - Math.floor(random() * 125 + 1) * DAY),
      };
    }),
  });
  const others = await prisma.patient.findMany({ where: { clinicId, id: { not: demo.id } } });

  // Histórico de 120 días y agenda de las próximas 5 semanas, siempre en huecos que el motor da por válidos.
  const patientBusy = new Map<string, Interval[]>();
  const appointments: Prisma.AppointmentCreateManyInput[] = [];
  const payments: { index: number; paid: boolean }[] = [];
  const add = (
    p: (typeof professionals)[number],
    service: typeof general,
    patientId: string,
    start: number,
    status: AppointmentStatus,
  ) => {
    const end = start + service.durationMinutes * 60_000;
    const blockedUntil = end + service.bufferMinutes * 60_000;
    const mine = patientBusy.get(patientId) ?? [];
    if (status !== 'CANCELLED') {
      if (mine.some((b) => start < b.end && b.start < end)) return false;
      p.busy.push({ start, end: blockedUntil });
      patientBusy.set(patientId, [...mine, { start, end }]);
    }
    const createdAt = new Date(Math.min(now, start - (2 + random() * 12) * DAY));
    payments.push({ index: appointments.length, paid: status === 'COMPLETED' && random() < 0.94 });
    appointments.push({
      clinicId,
      patientId,
      professionalId: p.row.id,
      serviceId: service.id,
      startsAt: new Date(start),
      endsAt: new Date(end),
      blockedUntil: new Date(blockedUntil),
      status,
      priceCents: service.priceCents,
      durationMinutes: service.durationMinutes,
      createdAt,
      ...(status === 'CANCELLED' && {
        cancelledAt: new Date(Math.min(now, start - DAY)),
        cancelReason: 'No puede asistir',
      }),
    });
    return true;
  };
  const slotsFor = (p: (typeof professionals)[number], service: typeof general, date: string) =>
    computeSlots({
      timezone,
      from: date,
      to: date,
      openingHours,
      workingHours: p.hours,
      closures,
      busy: p.busy,
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,
      slotIntervalMinutes: 15,
      earliest: 0,
      latest: Infinity,
    }).get(date) ?? [];

  const [marta, alvaro] = professionals as [
    (typeof professionals)[number],
    (typeof professionals)[number],
  ];
  const bookDemo = (
    p: typeof marta,
    service: typeof general,
    fromDay: number,
    status: AppointmentStatus,
  ) => {
    for (let d = fromDay; d < fromDay + 10; d++) {
      const start = slotsFor(p, service, localDate(now + d * DAY, timezone))[4];
      if (start && add(p, service, demo.id, start, status)) return;
    }
  };
  bookDemo(alvaro, estudio!, -95, 'COMPLETED');
  bookDemo(marta, quiropodia!, -50, 'COMPLETED');
  bookDemo(marta, quiropodia!, -20, 'CANCELLED');
  bookDemo(marta, quiropodia!, 6, 'CONFIRMED');

  for (let d = -120; d <= 35; d++) {
    const date = localDate(now + d * DAY, timezone);
    const load = d <= 0 ? 0.62 + (d + 120) / 600 : Math.max(0.12, 0.7 - d * 0.02);
    for (const p of professionals) {
      const target = Math.round(9 * load + random() * 2 - 1);
      for (let n = 0; n < target; n++) {
        const service = pick(p.offered);
        const options = slotsFor(p, service, date);
        if (!options.length) break;
        const start = pick(options);
        const r = random();
        const status =
          start + service.durationMinutes * 60_000 < now
            ? r < 0.09
              ? 'CANCELLED'
              : r < 0.14
                ? 'NO_SHOW'
                : 'COMPLETED'
            : r < 0.05
              ? 'CANCELLED'
              : 'CONFIRMED';
        add(p, service, pick(others).id, start, status);
      }
    }
  }
  const created = await prisma.appointment.createManyAndReturn({
    data: appointments,
    select: { id: true, priceCents: true, startsAt: true },
  });
  await prisma.payment.createMany({
    data: created.map((a, i) => ({
      appointmentId: a.id,
      amountCents: a.priceCents,
      ...(payments[i]!.paid && {
        status: 'PAID' as const,
        method: pick(['CASH', 'CARD_TERMINAL', 'CARD_TERMINAL', 'BIZUM'] as const),
        paidAt: a.startsAt,
      }),
    })),
  });

  await prisma.notification.create({
    data: {
      clinicId,
      userId: demoUser.id,
      channel: 'IN_APP',
      type: 'ANNOUNCEMENT',
      status: 'SENT',
      title: 'Horario de sábados',
      body: 'Ya puedes reservar biomecánica y podología deportiva los sábados por la mañana.',
      scheduledFor: new Date(now - 2 * DAY),
    },
  });
  console.log(
    `Listo: ${appointments.length} citas, ${others.length + 1} pacientes.${isPublicDemo ? '' : ` Contraseña de las cuentas de demostración: ${DEMO_PASSWORD}`}`,
  );
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
