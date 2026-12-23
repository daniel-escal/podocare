import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { BookingFlow } from '@/features/portal/booking/BookingFlow';
import { Confirmation } from '@/features/portal/booking/Confirmation';
import { useBookingParams } from '@/features/portal/booking/useBookingParams';
import { useProfessionals, useServices } from '@/features/portal/queries';
import { ErrorState, ListSkeleton, PageTitle, tall, useTitle } from '@/features/portal/ui';
import { useClinic, useSession } from '@/lib/session';

export default function BookingPage() {
  useTitle('Reservar cita');
  const { status, user } = useSession();
  const clinic = useClinic();
  const services = useServices();
  const professionals = useProfessionals();
  const { confirmed } = useBookingParams();

  if (user && user.role !== 'PATIENT') {
    return (
      <>
        <PageTitle intro="Has entrado con una cuenta del personal. Las reservas para pacientes se crean desde el panel.">
          Usa el panel para reservar
        </PageTitle>
        <Button asChild className={tall}>
          <Link to="/panel/agenda">Ir a la agenda</Link>
        </Button>
      </>
    );
  }
  const queries = [clinic, services, professionals];
  const failed = queries.find((q) => q.isError);
  if (failed)
    return (
      <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />
    );
  if (status === 'loading' || !clinic.data || !services.data || !professionals.data)
    return <ListSkeleton rows={4} />;
  if (confirmed && user) return <Confirmation id={confirmed} clinic={clinic.data} />;
  return (
    <BookingFlow clinic={clinic.data} services={services.data} professionals={professionals.data} />
  );
}
