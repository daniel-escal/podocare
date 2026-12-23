import {
  formatLongDate,
  formatTime,
  fullName,
  rescheduleSchema,
  type Appointment,
  type RescheduleInput,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { formResolver } from '../lib/forms';
import { useInvalidateAppointments, useProfessionals } from '../lib/queries';
import { today, toWall } from '../lib/time';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { Field } from '../ui/Field';
import { NativeSelect } from '../ui/NativeSelect';
import { SlotPicker } from './SlotPicker';

export function RescheduleDialog({
  appointment,
  tz,
  onClose,
}: {
  appointment: Appointment;
  tz: string;
  onClose: () => void;
}) {
  const invalidate = useInvalidateAppointments();
  const professionals = useProfessionals();
  const [date, setDate] = useState(() => {
    const current = toWall(appointment.startsAt, tz).slice(0, 10);
    return current < today(tz) ? today(tz) : current;
  });
  const form = useForm<RescheduleInput>({
    resolver: formResolver(rescheduleSchema),
    defaultValues: { startsAt: '', professionalId: appointment.professional.id },
  });
  const [startsAt, professionalId = ''] = useWatch({
    control: form.control,
    name: ['startsAt', 'professionalId'],
  });
  const mutation = useMutation({
    mutationFn: (input: RescheduleInput) => api.appointments.reschedule(appointment.id, input),
    onSuccess: async () => {
      toast.success('Cita cambiada');
      await invalidate();
      onClose();
    },
    onError: async (e) => {
      toast.error(errorMessage(e));
      form.setValue('startsAt', '');
      await invalidate();
    },
  });
  const options = (professionals.data ?? []).filter(
    (p) =>
      p.id === appointment.professional.id ||
      (p.isActive && p.serviceIds.includes(appointment.service.id)),
  );
  const reset = () => form.setValue('startsAt', '');

  return (
    <AppDialog
      open
      onClose={onClose}
      title="Cambiar fecha u hora"
      description={`${fullName(appointment.patient)} · ahora ${formatLongDate(appointment.startsAt, tz)} a las ${formatTime(appointment.startsAt, tz)}`}
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nueva fecha">
            {(f) => (
              <Input
                {...f}
                type="date"
                min={today(tz)}
                className="h-11 md:h-9"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  reset();
                }}
              />
            )}
          </Field>
          <Field label="Profesional">
            {(f) => (
              <NativeSelect
                {...f}
                value={professionalId}
                onChange={(e) => {
                  form.setValue('professionalId', e.target.value);
                  reset();
                }}
              >
                {options.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fullName(p)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
        <SlotPicker
          serviceId={appointment.service.id}
          professionalId={professionalId}
          date={date}
          excludeAppointmentId={appointment.id}
          tz={tz}
          value={startsAt}
          onChange={(v) => form.setValue('startsAt', v, { shouldValidate: true })}
          error={form.formState.errors.startsAt && 'Elige una hora'}
        />
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            Cambiar cita
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
