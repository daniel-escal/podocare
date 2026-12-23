import {
  updateClinicSchema,
  type ClinicSettings,
  type UpdateClinicInput,
} from '@podocare/contracts';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formResolver } from '../lib/forms';
import { Field } from '../ui/Field';
import { useSettingsMutation } from './useSettingsMutation';

const FIELDS = [
  [
    'slotIntervalMinutes',
    'Intervalo entre horas ofrecidas (min)',
    'Cada cuánto empieza un hueco.',
    5,
    120,
  ],
  [
    'minNoticeMinutes',
    'Antelación mínima para reservar (min)',
    'Aplica a las reservas de pacientes.',
    0,
    20160,
  ],
  ['maxAdvanceDays', 'Se puede reservar con hasta (días)', 'Hacia el futuro.', 1, 365],
  ['cancellationNoticeHours', 'Plazo para cancelar (horas)', 'Antes de la cita.', 0, 336],
  ['rescheduleNoticeHours', 'Plazo para cambiar (horas)', 'Antes de la cita.', 0, 336],
  ['maxActiveAppointments', 'Citas futuras por paciente', 'Máximo a la vez.', 1, 50],
] as const;

export function PoliciesForm({ settings }: { settings: ClinicSettings }) {
  const form = useForm<UpdateClinicInput>({
    resolver: formResolver(updateClinicSchema),
    defaultValues: Object.fromEntries(FIELDS.map(([name]) => [name, settings[name]])),
  });
  const mutation = useSettingsMutation(api.clinic.update, 'Reglas guardadas');
  return (
    <form
      noValidate
      className="max-w-2xl space-y-4"
      onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
    >
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {FIELDS.map(([name, label, hint, min, max]) => (
          <Field
            key={name}
            label={label}
            hint={hint}
            error={form.formState.errors[name] && `Escribe un número entre ${min} y ${max}`}
          >
            {(f) => (
              <Input
                {...f}
                type="number"
                min={min}
                max={max}
                className="h-11 tabular-nums md:h-9"
                {...form.register(name, { valueAsNumber: true })}
              />
            )}
          </Field>
        ))}
      </div>
      <Button type="submit" className="h-11 md:h-9" disabled={mutation.isPending}>
        Guardar reglas
      </Button>
    </form>
  );
}
