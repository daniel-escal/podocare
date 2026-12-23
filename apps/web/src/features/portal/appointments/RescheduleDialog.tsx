import { ApiError } from '@podocare/api-client';
import {
  formatLongDate,
  formatTime,
  fullName,
  type Appointment,
  type PublicClinic,
} from '@podocare/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { cn } from '@/lib/utils';
import { DatePicker, TimePicker } from '../SlotPickers';
import { Notice, SubmitButton, tall } from '../ui';

export function RescheduleDialog({
  appointment,
  clinic,
  onClose,
}: {
  appointment: Appointment;
  clinic: PublicClinic;
  onClose: () => void;
}) {
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const query = {
    serviceId: appointment.service.id,
    professionalId: appointment.professional.id,
    excludeAppointmentId: appointment.id,
  };
  const reschedule = useMutation({
    mutationFn: (startsAt: string) => api.appointments.reschedule(appointment.id, { startsAt }),
    onSuccess: () => {
      toast.success('Cita cambiada');
      for (const key of ['appointments', 'availability', 'notifications'])
        void queryClient.invalidateQueries({ queryKey: [key] });
      onClose();
    },
    onError: (error) => {
      if (!(error instanceof ApiError) || error.code !== 'SLOT_TAKEN') return;
      setTime(null);
      void queryClient.invalidateQueries({ queryKey: ['availability'] });
    },
  });
  const describe = (iso: string) =>
    `${formatLongDate(iso, clinic.timezone).toLowerCase()} a las ${formatTime(iso, clinic.timezone)}`;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[92dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl leading-tight">Cambiar fecha de la cita</DialogTitle>
          <DialogDescription className="text-base">
            {appointment.service.name} con {fullName(appointment.professional)}. Ahora:{' '}
            {describe(appointment.startsAt)}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (time) reschedule.mutate(time);
          }}
        >
          <DatePicker
            clinic={clinic}
            query={query}
            selected={date}
            onSelect={(d) => {
              setDate(d);
              setTime(null);
            }}
          />
          {reschedule.isError && (
            <Notice tone="warning">{errorMessage(reschedule.error)} Elige otra hora.</Notice>
          )}
          {date && (
            <TimePicker
              clinic={clinic}
              query={query}
              date={date}
              selected={time}
              onSelect={(s) => {
                setTime(s.startsAt);
                reschedule.reset();
              }}
            />
          )}
          {time && (
            <p role="status" className="font-medium">
              Nueva fecha: {describe(time)}.
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className={cn(tall, 'border-input')}
              onClick={onClose}
            >
              Mantener fecha
            </Button>
            <SubmitButton pending={reschedule.isPending} disabled={!time}>
              Cambiar cita
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
