import { formatTime, fullName, type Appointment, type AvailabilitySlot } from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, ErrorState, Notice, Query, Skeleton } from '@/components/States';
import { Text } from '@/components/Text';
import { Calendar } from '@/features/booking/Calendar';
import { TimeSlots } from '@/features/booking/TimeSlots';
import { useAvailability } from '@/features/booking/useAvailability';
import { api, errorMessage, hasCode } from '@/lib/api';
import { dateTimeLabel, longDate } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { useAppointment, useInvalidateAppointments, useTimezone } from '@/lib/queries';

export function Reschedule({ id, onDone }: { id: string; onDone: () => void }) {
  const query = useAppointment(id);
  if (!query.data) {
    return (
      <Screen safeBottom>
        <Query query={query}>{() => null}</Query>
      </Screen>
    );
  }
  return <Picker appointment={query.data} onDone={onDone} />;
}

function Picker({ appointment: a, onDone }: { appointment: Appointment; onDone: () => void }) {
  const tz = useTimezone();
  const invalidate = useInvalidateAppointments();
  const [date, setDate] = useState<string>();
  const [slot, setSlot] = useState<AvailabilitySlot>();
  const availability = useAvailability({
    serviceId: a.service.id,
    professionalId: a.professional.id,
    excludeAppointmentId: a.id,
  });
  const move = useMutation({
    mutationFn: (startsAt: string) => api.appointments.reschedule(a.id, { startsAt }),
    onSuccess: async () => {
      successHaptic();
      await invalidate();
      onDone();
    },
    onError: (e) => {
      if (!hasCode(e, 'SLOT_TAKEN')) return;
      setSlot(undefined);
      void invalidate();
    },
  });
  const first = [...availability.slots.keys()].sort()[0];
  const daySlots = (date && availability.slots.get(date)) || [];

  return (
    <Screen
      safeBottom
      onRefresh={availability.refetch}
      footer={
        <>
          {slot && (
            <Text variant="small" tone="muted">
              Nueva cita: {dateTimeLabel(slot.startsAt, tz)}
            </Text>
          )}
          <Button
            label="Cambiar cita"
            disabled={!slot}
            busy={move.isPending}
            onPress={() => slot && move.mutate(slot.startsAt)}
          />
        </>
      }
    >
      <Text tone="muted">
        Ahora: {dateTimeLabel(a.startsAt, tz)} con {fullName(a.professional)}. La cita no cambia
        hasta que confirmes.
      </Text>
      {move.error && <Notice tone="warning">{errorMessage(move.error)}</Notice>}
      {availability.error ? (
        <ErrorState error={availability.error} onRetry={() => void availability.refetch()} />
      ) : availability.isPending ? (
        <Skeleton rows={1} height={320} />
      ) : !first ? (
        <Empty
          title="No hay huecos disponibles"
          message="Llama a la clínica para buscar otra hora."
        />
      ) : (
        <>
          <Calendar
            available={(d) => availability.slots.has(d)}
            selected={date}
            initial={first}
            min={availability.today}
            max={availability.lastDate}
            onSelect={(d) => {
              setDate(d);
              setSlot(undefined);
            }}
          />
          {date ? (
            <Section title={longDate(date)}>
              {daySlots.length ? (
                <TimeSlots
                  slots={daySlots}
                  timezone={tz}
                  selected={slot?.startsAt}
                  onSelect={setSlot}
                />
              ) : (
                <Empty title="No quedan huecos ese día" message="Elige otra fecha." />
              )}
            </Section>
          ) : (
            <Text variant="small" tone="muted">
              Elige un día resaltado para ver las horas.
            </Text>
          )}
          {slot && (
            <Text accessibilityLiveRegion="polite" variant="strong">
              Hora elegida: {formatTime(slot.startsAt, tz)}
            </Text>
          )}
        </>
      )}
    </Screen>
  );
}
