import { router, useLocalSearchParams } from 'expo-router';
import { Reschedule } from '@/features/appointments/Reschedule';

export default function RescheduleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const done = () => (router.canGoBack() ? router.back() : router.replace(`/appointment/${id}`));
  return <Reschedule id={id} onDone={done} />;
}
