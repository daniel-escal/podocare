import { router } from 'expo-router';
import { BookingFlow } from '@/features/booking/BookingFlow';
import { setHandoff } from '@/features/booking/handoff';

/** Primera reserva: la cuenta se crea en el último paso. */
export default function FirstBooking() {
  return (
    <BookingFlow
      safeTop
      onExit={() => router.back()}
      onLogin={(draft) => {
        setHandoff({ draft });
        router.push('/login');
      }}
    />
  );
}
