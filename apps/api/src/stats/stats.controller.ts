import { Controller, Get, Injectable, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { statsQuerySchema, type StatsOverview } from '@podocare/contracts';
import { DateTime } from 'luxon';
import { createZodDto } from 'nestjs-zod';
import { CurrentActor, Roles, type Actor } from '../common/access';
import { PrismaService } from '../common/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { dayRange, localDate } from '../scheduling/schedule';

class StatsQueryDto extends createZodDto(statsQuerySchema) {}
const ratio = (part: number, total: number) =>
  total ? Math.round((part / total) * 1000) / 1000 : 0;

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(actor: Actor, q: StatsQueryDto): Promise<StatsOverview> {
    const { clinicId } = actor;
    const { timezone } = await this.prisma.clinic.findUniqueOrThrow({
      where: { id: clinicId },
      select: { timezone: true },
    });
    const range = dayRange(q.from, q.to, timezone);
    const todayDate = localDate(Date.now(), timezone);
    const today = dayRange(todayDate, todayDate, timezone);
    const inRange = Prisma.sql`a."clinicId" = ${clinicId}::uuid AND a."startsAt" >= ${range.start} AND a."startsAt" < ${range.end}
      ${q.professionalId ? Prisma.sql`AND a."professionalId" = ${q.professionalId}::uuid` : Prisma.empty}`;
    // Fecha local de la clínica: agrupar en UTC movería de día las citas cercanas a medianoche.
    const local = Prisma.sql`(a."startsAt" AT TIME ZONE ${timezone})`;
    const booked = Prisma.sql`a.status <> 'CANCELLED'`;
    const revenue = Prisma.sql`COALESCE(SUM(a."priceCents") FILTER (WHERE a.status IN ('CONFIRMED','COMPLETED')), 0)::int`;
    const scope = { clinicId, ...(q.professionalId && { professionalId: q.professionalId }) };

    const [
      todayRows,
      upcoming,
      totalPatients,
      newPatients,
      [totals],
      daily,
      monthly,
      byService,
      byProfessional,
    ] = await Promise.all([
      this.prisma.appointment.groupBy({
        by: ['status'],
        where: { ...scope, startsAt: { gte: today.start, lt: today.end } },
        _count: true,
      }),
      this.prisma.appointment.count({
        where: { ...scope, status: 'CONFIRMED', startsAt: { gt: new Date() } },
      }),
      this.prisma.patient.count({ where: { clinicId, anonymizedAt: null } }),
      this.prisma.patient.count({
        where: { clinicId, anonymizedAt: null, createdAt: { gte: range.start, lt: range.end } },
      }),
      this.prisma.$queryRaw<
        {
          appointments: number;
          completed: number;
          cancelled: number;
          noShow: number;
          revenue: number;
          collected: number;
        }[]
      >`
        SELECT COUNT(*)::int AS appointments, COUNT(*) FILTER (WHERE a.status = 'COMPLETED')::int AS completed,
          COUNT(*) FILTER (WHERE a.status = 'CANCELLED')::int AS cancelled, COUNT(*) FILTER (WHERE a.status = 'NO_SHOW')::int AS "noShow",
          ${revenue} AS revenue, COALESCE(SUM(p."amountCents") FILTER (WHERE p.status = 'PAID'), 0)::int AS collected
        FROM "Appointment" a LEFT JOIN "Payment" p ON p."appointmentId" = a.id WHERE ${inRange}`,
      this.prisma.$queryRaw<
        { date: string; appointments: number; cancelled: number; revenueCents: number }[]
      >`
        SELECT to_char(${local}, 'YYYY-MM-DD') AS date, COUNT(*) FILTER (WHERE ${booked})::int AS appointments,
          COUNT(*) FILTER (WHERE a.status = 'CANCELLED')::int AS cancelled, ${revenue} AS "revenueCents"
        FROM "Appointment" a WHERE ${inRange} GROUP BY 1`,
      this.prisma.$queryRaw<StatsOverview['monthly']>`
        SELECT to_char(${local}, 'YYYY-MM') AS month, COUNT(*) FILTER (WHERE ${booked})::int AS appointments, ${revenue} AS "revenueCents"
        FROM "Appointment" a WHERE ${inRange} GROUP BY 1 ORDER BY 1`,
      this.prisma.$queryRaw<StatsOverview['byService']>`
        SELECT s.id AS "serviceId", s.name, COUNT(*) FILTER (WHERE ${booked})::int AS appointments, ${revenue} AS "revenueCents"
        FROM "Appointment" a JOIN "Service" s ON s.id = a."serviceId" WHERE ${inRange} GROUP BY s.id ORDER BY 3 DESC, s.name`,
      this.prisma.$queryRaw<StatsOverview['byProfessional']>`
        SELECT r.id AS "professionalId", r."firstName" || ' ' || r."lastName" AS name, r.color,
          COUNT(*) FILTER (WHERE ${booked})::int AS appointments, COUNT(*) FILTER (WHERE a.status = 'COMPLETED')::int AS completed,
          COUNT(*) FILTER (WHERE a.status = 'NO_SHOW')::int AS "noShow",
          COALESCE(SUM(a."durationMinutes") FILTER (WHERE ${booked}), 0)::int AS "bookedMinutes", ${revenue} AS "revenueCents"
        FROM "Appointment" a JOIN "Professional" r ON r.id = a."professionalId" WHERE ${inRange} GROUP BY r.id ORDER BY 4 DESC, 2`,
    ]);

    const t = totals!;
    const countToday = (s?: string) =>
      todayRows
        .filter((r) => (s ? r.status === s : r.status !== 'CANCELLED'))
        .reduce((n, r) => n + r._count, 0);
    const byDate = new Map(daily.map((d) => [d.date, d]));
    const filled: StatsOverview['daily'] = [];
    for (let d = DateTime.fromISO(q.from); d <= DateTime.fromISO(q.to); d = d.plus({ days: 1 })) {
      const date = d.toISODate()!;
      filled.push(byDate.get(date) ?? { date, appointments: 0, cancelled: 0, revenueCents: 0 });
    }
    return {
      today: {
        total: countToday(),
        confirmed: countToday('CONFIRMED'),
        completed: countToday('COMPLETED'),
      },
      upcoming,
      patients: { total: totalPatients, newInRange: newPatients },
      range: {
        appointments: t.appointments,
        completed: t.completed,
        cancelled: t.cancelled,
        noShow: t.noShow,
        cancellationRate: ratio(t.cancelled, t.appointments),
        noShowRate: ratio(t.noShow, t.completed + t.noShow),
        estimatedRevenueCents: t.revenue,
        collectedCents: t.collected,
      },
      daily: filled,
      monthly,
      byService,
      byProfessional,
    };
  }
}

@ApiTags('Estadísticas')
@ApiBearerAuth()
@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Roles('ADMIN')
  @Get('overview')
  @ApiOperation({ summary: 'Actividad, ingresos y rendimiento en un rango de fechas locales' })
  overview(@CurrentActor() actor: Actor, @Query() q: StatsQueryDto) {
    return this.stats.overview(actor, q);
  }
}
