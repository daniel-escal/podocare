import { Injectable } from '@nestjs/common';
import type { AvailabilityResponse } from '@podocare/contracts';
import { notFound } from '../common/errors';
import { PrismaService, type Tx } from '../common/prisma.service';
import { computeSlots, dateOnly, dayRange } from './schedule';

export interface SlotQuery {
  clinicId: string;
  serviceId: string;
  professionalId?: string;
  from: string;
  to: string;
  /** Al cambiar una cita, su propio hueco no cuenta como ocupado. */
  excludeAppointmentId?: string;
  /** El personal no está sujeto a la antelación mínima ni a la ventana máxima. */
  asStaff: boolean;
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  /** Con `tx` lee dentro de la transacción de la reserva, con las filas ya bloqueadas. */
  async slotsByProfessional(q: SlotQuery, tx: Tx = this.prisma) {
    const clinic = await tx.clinic.findUniqueOrThrow({
      where: { id: q.clinicId },
      include: { openingHours: true, closures: { where: { endDate: { gte: new Date(q.from) } } } },
    });
    const service = await tx.service.findFirst({
      where: { id: q.serviceId, clinicId: q.clinicId, isActive: true },
    });
    if (!service) throw notFound('Servicio');
    const { start, end } = dayRange(q.from, q.to, clinic.timezone);
    // El margen de una cita puede invadir el día siguiente.
    const reach = new Date(
      end.getTime() + (service.durationMinutes + service.bufferMinutes) * 60_000,
    );
    const professionals = await tx.professional.findMany({
      where: {
        clinicId: q.clinicId,
        isActive: true,
        services: { some: { serviceId: q.serviceId } },
        ...(q.professionalId && { id: q.professionalId }),
      },
      include: {
        workingHours: true,
        exceptions: { where: { startsAt: { lt: reach }, endsAt: { gt: start } } },
        appointments: {
          where: {
            status: { not: 'CANCELLED' },
            startsAt: { lt: reach },
            blockedUntil: { gt: start },
            ...(q.excludeAppointmentId && { id: { not: q.excludeAppointmentId } }),
          },
          select: { startsAt: true, blockedUntil: true },
        },
      },
      orderBy: { id: 'asc' },
    });
    const now = Date.now();
    const slots = new Map(
      professionals.map((p) => [
        p.id,
        computeSlots({
          timezone: clinic.timezone,
          from: q.from,
          to: q.to,
          openingHours: clinic.openingHours,
          workingHours: p.workingHours,
          closures: clinic.closures.map((c) => ({
            startDate: dateOnly(c.startDate),
            endDate: dateOnly(c.endDate),
          })),
          busy: [
            ...p.appointments.map((a) => ({
              start: a.startsAt.getTime(),
              end: a.blockedUntil.getTime(),
            })),
            ...p.exceptions.map((e) => ({ start: e.startsAt.getTime(), end: e.endsAt.getTime() })),
          ],
          durationMinutes: service.durationMinutes,
          bufferMinutes: service.bufferMinutes,
          slotIntervalMinutes: clinic.slotIntervalMinutes,
          earliest: now + (q.asStaff ? 0 : clinic.minNoticeMinutes * 60_000),
          latest: q.asStaff ? Infinity : now + clinic.maxAdvanceDays * 86_400_000,
        }),
      ]),
    );
    return { clinic, service, slots };
  }

  async find(q: SlotQuery): Promise<AvailabilityResponse> {
    const { clinic, service, slots } = await this.slotsByProfessional(q);
    const days = new Map<string, Map<number, string[]>>();
    for (const [professionalId, byDate] of slots) {
      for (const [date, starts] of byDate) {
        const day = days.get(date) ?? new Map<number, string[]>();
        for (const t of starts) day.set(t, [...(day.get(t) ?? []), professionalId]);
        days.set(date, day);
      }
    }
    return {
      timezone: clinic.timezone,
      days: [...days]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, day]) => ({
          date,
          slots: [...day]
            .sort(([a], [b]) => a - b)
            .map(([t, professionalIds]) => ({
              startsAt: new Date(t).toISOString(),
              endsAt: new Date(t + service.durationMinutes * 60_000).toISOString(),
              professionalIds,
            })),
        })),
    };
  }
}
