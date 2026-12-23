import { toLocalDate, type PublicClinic } from '@podocare/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { addDays, lastDayOfMonth } from './dates';

export const useServices = () => useQuery({ queryKey: ['services'], queryFn: api.services.list });
export const useProfessionals = () =>
  useQuery({ queryKey: ['professionals'], queryFn: api.professionals.list });

export function bookingWindow(clinic: PublicClinic) {
  const today = toLocalDate(new Date(), clinic.timezone);
  return { today, last: addDays(today, clinic.maxAdvanceDays) };
}

export interface SlotQuery {
  serviceId: string;
  professionalId?: string;
  excludeAppointmentId?: string;
}

/** Huecos de un tramo de fechas, recortado a lo que la clínica permite reservar. */
export function useAvailability(clinic: PublicClinic, query: SlotQuery, from: string, to: string) {
  const { today, last } = bookingWindow(clinic);
  const start = from > today ? from : today;
  const end = to < last ? to : last;
  return useQuery({
    queryKey: ['availability', query, start, end],
    queryFn: () => api.availability({ ...query, from: start, to: end }),
    enabled: start <= end,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}
export const useMonthAvailability = (clinic: PublicClinic, query: SlotQuery, month: string) =>
  useAvailability(clinic, query, `${month}-01`, lastDayOfMonth(month));
