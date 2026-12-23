import { router, useLocalSearchParams } from 'expo-router';
import { PatientAppointment } from '@/features/appointments/PatientAppointment';

export default function AppointmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PatientAppointment id={id} onReschedule={() => router.push(`/reschedule/${id}`)} />;
}
