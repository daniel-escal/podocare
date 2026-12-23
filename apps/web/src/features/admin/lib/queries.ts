import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from '@/lib/api';
import { useUser } from '@/lib/session';

export const keys = {
  appointments: ['admin', 'appointments'] as const,
  stats: ['admin', 'stats'] as const,
  patients: ['admin', 'patients'] as const,
  patient: ['admin', 'patient'] as const,
  professionals: ['admin', 'professionals'] as const,
  services: ['admin', 'services'] as const,
  exceptions: ['admin', 'exceptions'] as const,
  staff: ['admin', 'staff'] as const,
  settings: ['admin', 'settings'] as const,
  audit: ['admin', 'audit'] as const,
  availability: ['admin', 'availability'] as const,
  notifications: ['admin', 'notifications'] as const,
};

/** Invalida varias familias de consultas tras una mutación. */
export function useInvalidate() {
  const client: QueryClient = useQueryClient();
  return useCallback(
    (...families: (keyof typeof keys)[]) =>
      Promise.all(families.map((f) => client.invalidateQueries({ queryKey: keys[f] }))),
    [client],
  );
}

/** Todo lo que cambia al tocar una cita. */
export function useInvalidateAppointments() {
  const invalidate = useInvalidate();
  return useCallback(
    () =>
      invalidate('appointments', 'stats', 'patients', 'patient', 'availability', 'notifications'),
    [invalidate],
  );
}

/** Podología solo puede usar el listado público. */
export function useProfessionals() {
  const { role } = useUser();
  return useQuery({
    queryKey: [...keys.professionals, role === 'PODIATRIST' ? 'public' : 'all'],
    queryFn: () => (role === 'PODIATRIST' ? api.professionals.list() : api.professionals.listAll()),
  });
}
export const useAllProfessionals = () =>
  useQuery({ queryKey: [...keys.professionals, 'all'], queryFn: api.professionals.listAll });

export function useServices() {
  const { role } = useUser();
  return useQuery({
    queryKey: [...keys.services, role === 'PODIATRIST' ? 'public' : 'all'],
    queryFn: () => (role === 'PODIATRIST' ? api.services.list() : api.services.listAll()),
  });
}
