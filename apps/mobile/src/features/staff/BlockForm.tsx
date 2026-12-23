import { zodResolver } from '@hookform/resolvers/zod';
import { createExceptionSchema, type CreateExceptionInput } from '@podocare/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/Button';
import { Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Notice } from '@/components/States';
import { Text } from '@/components/Text';
import { Input } from '@/components/TextField';
import { Calendar } from '@/features/booking/Calendar';
import { api, errorMessage } from '@/lib/api';
import { addDays, longDate, toInstant, todayIn } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { useInvalidateAppointments, useTimezone } from '@/lib/queries';
import { useUser } from '@/lib/session';
import { TimePicker } from './TimePicker';

export function BlockForm({ onDone }: { onDone: () => void }) {
  const professionalId = useUser().professionalId ?? '';
  const tz = useTimezone();
  const today = todayIn(tz);
  const client = useQueryClient();
  const invalidate = useInvalidateAppointments();
  const [date, setDate] = useState(today);
  const [whole, setWhole] = useState<'hours' | 'day'>('hours');
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const { control, handleSubmit, setValue, formState } = useForm<CreateExceptionInput>({
    resolver: zodResolver(createExceptionSchema),
    defaultValues: { reason: '' },
  });
  const reason = useWatch({ control, name: 'reason' });
  const save = useMutation({
    mutationFn: (input: CreateExceptionInput) =>
      api.professionals.addException(professionalId, input),
    onSuccess: async () => {
      successHaptic();
      await Promise.all([client.invalidateQueries({ queryKey: ['exceptions'] }), invalidate()]);
      onDone();
    },
  });
  const submit = () => {
    setValue('startsAt', toInstant(date, whole === 'day' ? '00:00' : start, tz));
    setValue(
      'endsAt',
      whole === 'day' ? toInstant(addDays(date, 1), '00:00', tz) : toInstant(date, end, tz),
    );
    void handleSubmit((v) => save.mutate(v))();
  };
  // El esquema valida el rango completo, así que su error llega sin campo concreto.
  const rangeError =
    whole === 'hours' && end <= start ? 'La hora de fin debe ser posterior a la de inicio' : null;

  return (
    <Screen
      safeBottom
      footer={
        <Button
          label="Bloquear horas"
          busy={save.isPending}
          disabled={!!rangeError}
          onPress={submit}
        />
      }
    >
      <Section title={longDate(date)}>
        <Calendar
          available={() => true}
          selected={date}
          min={today}
          max={addDays(today, 365)}
          onSelect={setDate}
        />
      </Section>
      <Segmented
        value={whole}
        onChange={setWhole}
        options={[
          { value: 'hours', label: 'Unas horas' },
          { value: 'day', label: 'Todo el día' },
        ]}
      />
      {whole === 'hours' && (
        <>
          <TimePicker label="Desde" value={start} onChange={setStart} />
          <TimePicker label="Hasta" value={end} onChange={setEnd} />
        </>
      )}
      <Input
        label="Motivo (opcional)"
        value={reason ?? ''}
        onChangeText={(v) => setValue('reason', v)}
        maxLength={120}
        error={formState.errors.reason?.message}
      />
      {rangeError && <Notice tone="warning">{rangeError}</Notice>}
      {save.error && <Notice tone="danger">{errorMessage(save.error)}</Notice>}
      <Text variant="small" tone="muted">
        Horario de la clínica ({tz}).
      </Text>
    </Screen>
  );
}
