import { ApiError } from '@podocare/api-client';
import type { Appointment } from '@podocare/contracts';
import { QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Los errores 4xx no se arreglan repitiendo.
        retry: (count, e) =>
          count < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
      },
    },
  });

export const useClinic = () =>
  useQuery({ queryKey: ['clinic'], queryFn: api.clinic.get, staleTime: 5 * 60_000 });
export const useTimezone = () => useClinic().data?.timezone ?? 'Europe/Madrid';
export const useServices = () => useQuery({ queryKey: ['services'], queryFn: api.services.list });
export const useProfessionals = () =>
  useQuery({ queryKey: ['professionals'], queryFn: api.professionals.list });
export const useNotifications = () =>
  useQuery({ queryKey: ['notifications'], queryFn: api.notifications.list });
export const useMyAppointments = () =>
  useQuery({
    queryKey: ['appointments', 'mine'],
    queryFn: () => api.appointments.list({ order: 'desc', pageSize: 200 }),
  });
export const useAppointment = (id: string) =>
  useQuery({
    queryKey: ['appointments', 'one', id],
    queryFn: () => api.appointments.get(id),
    enabled: !!id,
  });

export const isUpcoming = (a: Appointment, now = Date.now()) =>
  a.status === 'CONFIRMED' && Date.parse(a.endsAt) > now;
export function splitAppointments(items: Appointment[]) {
  const now = Date.now();
  return {
    upcoming: items
      .filter((a) => isUpcoming(a, now))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    history: items
      .filter((a) => !isUpcoming(a, now))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt)),
  };
}

/** Tras crear, cambiar o cerrar una cita, todo lo que depende de ella deja de valer. */
export function useInvalidateAppointments() {
  const client = useQueryClient();
  return () =>
    Promise.all(
      ['appointments', 'availability', 'notifications'].map((key) =>
        client.invalidateQueries({ queryKey: [key] }),
      ),
    );
}
