import { useLocalSearchParams } from 'expo-router';
import { StaffAppointment } from '@/features/staff/StaffAppointment';

export default function VisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StaffAppointment id={id} />;
}
