import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { BookingFlow } from '@/features/booking/BookingFlow';
import type { Draft } from '@/features/booking/handoff';

export default function Book() {
  const { serviceId, professionalId, startsAt, notice } =
    useLocalSearchParams<Record<keyof Draft, string>>();
  const initial = useMemo<Draft | undefined>(
    () =>
      serviceId
        ? { serviceId, professionalId, startsAt, notice: notice as Draft['notice'] }
        : undefined,
    [serviceId, professionalId, startsAt, notice],
  );
  const clear = useCallback(
    () =>
      router.setParams({
        serviceId: undefined,
        professionalId: undefined,
        startsAt: undefined,
        notice: undefined,
      }),
    [],
  );
  return (
    <BookingFlow
      safeTop
      initial={initial}
      onInitialUsed={clear}
      onBooked={(a) => router.push(`/booked/${a.id}`)}
    />
  );
}
