import type { AvailabilitySlot } from '@podocare/contracts';
import { useQueries } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { availabilityChunks, todayIn } from '@/lib/dates';
import { useClinic } from '@/lib/queries';

interface Params {
  serviceId?: string;
  professionalId?: string;
  excludeAppointmentId?: string;
}

export function useAvailability({ serviceId, professionalId, excludeAppointmentId }: Params) {
  const clinic = useClinic();
  const today = todayIn(clinic.data?.timezone ?? 'Europe/Madrid');
  const chunks = clinic.data ? availabilityChunks(today, clinic.data.maxAdvanceDays) : [];
  const results = useQueries({
    queries: chunks.map(({ from, to }) => ({
      queryKey: [
        'availability',
        serviceId,
        professionalId ?? 'any',
        excludeAppointmentId ?? '',
        from,
        to,
      ],
      queryFn: () =>
        api.availability({
          serviceId: serviceId ?? '',
          professionalId,
          excludeAppointmentId,
          from,
          to,
        }),
      enabled: !!serviceId,
      staleTime: 0,
    })),
  });

  const slots = new Map<string, AvailabilitySlot[]>();
  for (const r of results)
    for (const day of r.data?.days ?? []) if (day.slots.length) slots.set(day.date, day.slots);
  const error = clinic.error ?? results.find((r) => r.error)?.error ?? null;

  return {
    slots,
    today,
    lastDate: chunks.at(-1)?.to ?? today,
    timezone: clinic.data?.timezone ?? 'Europe/Madrid',
    isPending: !error && (!clinic.data || results.some((r) => r.isPending)),
    error,
    refetch: () => Promise.all([clinic.refetch(), ...results.map((r) => r.refetch())]),
  };
}
export type Availability = ReturnType<typeof useAvailability>;
