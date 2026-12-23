import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { dayRange } from '@/lib/dates';
import { useTimezone } from '@/lib/queries';

/** El servidor ya limita a podología sus propias citas; recepción ve todas. */
export function useDayAgenda(date: string) {
  const tz = useTimezone();
  return useQuery({
    queryKey: ['appointments', 'day', date, tz],
    queryFn: () => api.appointments.list({ ...dayRange(date, tz), pageSize: 500 }),
    refetchInterval: 60_000,
  });
}
