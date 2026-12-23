import {
  formatLongDate,
  formatTime,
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { cn } from '@/lib/utils';
import { Notice, SubmitButton, tall } from '../ui';

export function CancelDialog({
  appointment,
  clinic,
  onClose,
}: {
  appointment: Appointment;
  clinic: PublicClinic;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => api.appointments.cancel(appointment.id, reason.trim() || undefined),
    onSuccess: () => {
      toast.success('Cita cancelada');
      for (const key of ['appointments', 'availability', 'notifications'])
        void queryClient.invalidateQueries({ queryKey: [key] });
      onClose();
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: ['appointments'] }),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl leading-tight">¿Cancelar esta cita?</DialogTitle>
          <DialogDescription className="text-base">
            {appointment.service.name},{' '}
            {formatLongDate(appointment.startsAt, clinic.timezone).toLowerCase()} a las{' '}
            {formatTime(appointment.startsAt, clinic.timezone)}. El hueco quedará libre.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            cancel.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason" className="text-base">
              Motivo (opcional)
            </Label>
            <Textarea
              id="cancel-reason"
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="bg-card text-base md:text-base"
            />
          </div>
          {cancel.isError && <Notice>{errorMessage(cancel.error)}</Notice>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className={cn(tall, 'border-input')}
              onClick={onClose}
            >
              Mantener cita
            </Button>
            <SubmitButton variant="destructive" pending={cancel.isPending}>
              Cancelar cita
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
