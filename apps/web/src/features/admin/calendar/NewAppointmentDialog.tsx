import {
  createAppointmentSchema,
  formatDuration,
  formatPrice,
  fullName,
  type CreateAppointmentInput,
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
import { useInvalidateAppointments, useProfessionals, useServices } from '../lib/queries';
import { today } from '../lib/time';
import { AppDialog, FormActions } from '../ui/AppDialog';
import { Field } from '../ui/Field';
import { NativeSelect } from '../ui/NativeSelect';
import { PatientPicker, type PickedPatient } from './PatientPicker';
import { SlotPicker } from './SlotPicker';

export interface NewAppointmentDefaults {
  date?: string;
  startsAt?: string;
  professionalId?: string;
  patient?: PickedPatient;
}

export function NewAppointmentDialog({
  defaults,
  tz,
  onClose,
}: {
  defaults: NewAppointmentDefaults;
  tz: string;
  onClose: () => void;
}) {
  const invalidate = useInvalidateAppointments();
  const services = useServices();
  const professionals = useProfessionals();
  const [patient, setPatient] = useState<PickedPatient | null>(defaults.patient ?? null);
  const [date, setDate] = useState(
    defaults.date && defaults.date >= today(tz) ? defaults.date : today(tz),
  );
  const form = useForm<CreateAppointmentInput>({
    resolver: formResolver(createAppointmentSchema, ['professionalId']),
    defaultValues: {
      serviceId: '',
      professionalId: defaults.professionalId ?? '',
      startsAt: defaults.startsAt ?? '',
      patientId: defaults.patient?.id,
    },
  });
  const [serviceId, professionalId, startsAt] = useWatch({
    control: form.control,
    name: ['serviceId', 'professionalId', 'startsAt'],
  });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: api.appointments.create,
    onSuccess: async () => {
      toast.success('Cita creada');
      await invalidate();
      onClose();
    },
    onError: async (e) => {
      // Con el hueco ocupado se recargan las horas sin perder lo elegido.
      toast.error(errorMessage(e));
      form.setValue('startsAt', '');
      await invalidate();
    },
  });
  const activeServices = (services.data ?? []).filter((s) => s.isActive);
  const options = (professionals.data ?? []).filter(
    (p) => p.isActive && (!serviceId || p.serviceIds.includes(serviceId)),
  );
  const pick = (p: PickedPatient | null) => {
    setPatient(p);
    form.setValue('patientId', p?.id);
    if (p) form.clearErrors('patientId');
  };

  return (
    <AppDialog open onClose={onClose} title="Nueva cita" className="sm:max-w-xl">
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          if (!patient) {
            e.preventDefault();
            form.setError('patientId', { message: 'Elige un paciente' });
            return;
          }
          void form.handleSubmit((v) => mutation.mutate(v))(e);
        }}
      >
        <PatientPicker value={patient} onChange={pick} error={errors.patientId?.message} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Servicio"
            className="sm:col-span-2"
            error={errors.serviceId && 'Elige un servicio'}
          >
            {(f) => (
              <NativeSelect
                {...f}
                {...form.register('serviceId', { onChange: () => form.setValue('startsAt', '') })}
              >
                <option value="">Elige un servicio</option>
                {activeServices.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {formatDuration(s.durationMinutes)} · {formatPrice(s.priceCents)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Profesional">
            {(f) => (
              <NativeSelect
                {...f}
                value={professionalId ?? ''}
                onChange={(e) => {
                  form.setValue('professionalId', e.target.value);
                  form.setValue('startsAt', '');
                }}
              >
                <option value="">Primero disponible</option>
                {options.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fullName(p)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Fecha">
            {(f) => (
              <Input
                {...f}
                type="date"
                min={today(tz)}
                className="h-11 md:h-9"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  form.setValue('startsAt', '');
                }}
              />
            )}
          </Field>
        </div>
        <SlotPicker
          serviceId={serviceId}
          professionalId={professionalId ?? ''}
          date={date}
          tz={tz}
          value={startsAt}
          onChange={(v) => form.setValue('startsAt', v, { shouldValidate: true })}
          error={errors.startsAt && 'Elige una hora'}
        />
        <FormActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Volver
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            Crear cita
          </Button>
        </FormActions>
      </form>
    </AppDialog>
  );
}
