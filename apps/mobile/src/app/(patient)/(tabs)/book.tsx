import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { BookingFlow } from '@/features/booking/BookingFlow';

export default function Book() {
  const { serviceId } = useLocalSearchParams<{ serviceId?: string }>();
  const clear = useCallback(() => router.setParams({ serviceId: undefined }), []);
  return (
    <BookingFlow
      safeTop
      initialServiceId={serviceId}
      onInitialServiceUsed={clear}
      onBooked={(a) => router.push(`/booked/${a.id}`)}
    />
  );
}
