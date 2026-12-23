import type { EventInput } from '@fullcalendar/core';
import {
  fullName,
  type Appointment,
  type AvailabilityException,
  type Closure,
} from '@podocare/contracts';
import { addDays, toWall } from '../lib/time';
import { KIND_LABEL } from './BlockList';

export const appointmentEvents = (items: Appointment[], tz: string): EventInput[] =>
  items.map((a) => ({
    id: a.id,
    title: fullName(a.patient),
    start: toWall(a.startsAt, tz),
    end: toWall(a.endsAt, tz),
    startEditable: a.permissions.canReschedule,
    classNames: ['cita', `cita-${a.status.toLowerCase()}`],
    backgroundColor: `color-mix(in srgb, ${a.professional.color} 13%, white)`,
    borderColor: a.professional.color,
    textColor: 'var(--foreground)',
    extendedProps: { appointment: a },
  }));

export const blockEvents = (
  blocks: AvailabilityException[],
  tz: string,
  nameOf: (id: string) => string,
): EventInput[] =>
  blocks.map((e) => ({
    id: `bloqueo-${e.id}`,
    title: [KIND_LABEL[e.kind], nameOf(e.professionalId), e.reason].filter(Boolean).join(' · '),
    start: toWall(e.startsAt, tz),
    end: toWall(e.endsAt, tz),
    display: 'background',
    classNames: ['bloqueo'],
  }));

export const closureEvents = (closures: Closure[]): EventInput[] =>
  closures.map((c) => ({
    id: `cierre-${c.id}`,
    title: `Clínica cerrada · ${c.reason}`,
    start: `${c.startDate}T00:00:00`,
    end: `${addDays(c.endDate, 1)}T00:00:00`,
    display: 'background',
    classNames: ['bloqueo'],
  }));
