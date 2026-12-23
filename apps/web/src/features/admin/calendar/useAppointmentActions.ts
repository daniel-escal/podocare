import type { Appointment, RecordPaymentInput } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { useInvalidateAppointments } from '../lib/queries';

export function useAppointmentActions(id: string) {
  const invalidate = useInvalidateAppointments();
  const mutation = useMutation({
    mutationFn: ({ run }: { run: () => Promise<Appointment>; done: string }) => run(),
    onSuccess: (_, { done }) => toast.success(done),
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => invalidate(),
  });
  return {
    pending: mutation.isPending,
    cancel: (reason: string) =>
      mutation.mutate({
        run: () => api.appointments.cancel(id, reason || undefined),
        done: 'Cita cancelada',
      }),
    complete: () =>
      mutation.mutate({ run: () => api.appointments.complete(id), done: 'Cita completada' }),
    noShow: () =>
      mutation.mutate({ run: () => api.appointments.noShow(id), done: 'Marcada como no asistida' }),
    pay: (method: RecordPaymentInput['method']) =>
      mutation.mutate({
        run: () => api.appointments.recordPayment(id, { method }),
        done: 'Pago registrado',
      }),
    refund: () =>
      mutation.mutate({ run: () => api.appointments.refund(id), done: 'Devolución anotada' }),
  };
}
