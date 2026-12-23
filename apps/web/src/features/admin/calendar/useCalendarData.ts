import type { AppointmentStatus, PublicClinic } from '@podocare/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { keys } from '../lib/queries';
import { toWall } from '../lib/time';
import { appointmentEvents, blockEvents, closureEvents } from './events';

export interface Range {
  from: string;
  to: string;
}
export type StatusFilter = '' | 'all' | AppointmentStatus;

const hour = (n: number) => `${String(Math.min(24, Math.max(0, n))).padStart(2, '0')}:00:00`;

/** Citas y bloqueos del rango visible, ya convertidos a eventos. */
export function useCalendarData({
  clinic,
  range,
  professionalId,
  status,
  nameOf,
}: {
  clinic: PublicClinic;
  range: Range | null;
  professionalId: string;
  status: StatusFilter;
  nameOf: (id: string) => string;
}) {
  const tz = clinic.timezone;
  const filter = professionalId ? { professionalId } : {};
  const appointments = useQuery({
    queryKey: [...keys.appointments, 'calendar', range, professionalId],
    queryFn: () => api.appointments.list({ ...range, ...filter, pageSize: 500 }),
    enabled: !!range,
    placeholderData: keepPreviousData,
  });
  const blocks = useQuery({
    queryKey: [...keys.exceptions, range, professionalId],
    queryFn: () =>
      api.professionals.exceptions({ from: range?.from ?? '', to: range?.to ?? '', ...filter }),
    enabled: !!range,
    placeholderData: keepPreviousData,
  });

  const visible = useMemo(
    () =>
      (appointments.data?.items ?? []).filter((a) =>
        status === 'all' ? true : status ? a.status === status : a.status !== 'CANCELLED',
      ),
    [appointments.data, status],
  );
  const events = useMemo(
    () => [
      ...appointmentEvents(visible, tz),
      ...blockEvents(blocks.data ?? [], tz, nameOf),
      ...closureEvents(clinic.closures),
    ],
    [visible, blocks.data, tz, nameOf, clinic.closures],
  );

  // Franja visible: el horario de apertura con margen, ampliado si hay citas fuera.
  const starts = clinic.openingHours.map((r) => Math.floor(r.startMinute / 60));
  const ends = clinic.openingHours.map((r) => Math.ceil(r.endMinute / 60));
  for (const a of visible) {
    starts.push(Number(toWall(a.startsAt, tz).slice(11, 13)));
    ends.push(Number(toWall(a.endsAt, tz).slice(11, 13)) + 1);
  }
  const slotMin = hour(starts.length ? Math.min(...starts) : 8);
  const slotMax = hour(ends.length ? Math.max(...ends) : 21);

  return { appointments, blocks, events, visible, slotMin, slotMax };
}
