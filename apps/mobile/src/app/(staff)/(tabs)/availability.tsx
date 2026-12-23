import { formatTime, toLocalDate, type AvailabilityException } from '@podocare/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Group, Row } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Empty, Query } from '@/components/States';
import { Text } from '@/components/Text';
import { api, errorMessage } from '@/lib/api';
import { addDays, longDate, toInstant, todayIn } from '@/lib/dates';
import { useInvalidateAppointments, useTimezone } from '@/lib/queries';
import { useUser } from '@/lib/session';

function describe(e: AvailabilityException, tz: string) {
  const from = toLocalDate(e.startsAt, tz);
  const to = toLocalDate(new Date(Date.parse(e.endsAt) - 1), tz);
  const when =
    from === to
      ? `${formatTime(e.startsAt, tz)} - ${formatTime(e.endsAt, tz)}`
      : `Hasta el ${longDate(to).toLowerCase()}`;
  return {
    title: longDate(from),
    subtitle: [when, e.reason ?? (e.kind === 'VACATION' ? 'Vacaciones' : null)]
      .filter(Boolean)
      .join(' · '),
  };
}

export default function Availability() {
  const user = useUser();
  const professionalId = user.role === 'PODIATRIST' ? user.professionalId : null;
  if (!professionalId || !user.canManageAvailability) {
    return (
      <Screen safeTop>
        <Text variant="title">Disponibilidad</Text>
        <Empty
          icon="lock-closed-outline"
          title={
            user.role === 'PODIATRIST'
              ? 'No puedes cambiar tu disponibilidad'
              : 'Se gestiona desde el panel web'
          }
          message={
            user.role === 'PODIATRIST'
              ? 'Pide a administración que bloquee las horas por ti.'
              : 'Los horarios y bloqueos del equipo están en el panel web de PodoCare.'
          }
        />
      </Screen>
    );
  }
  return <Blocks professionalId={professionalId} />;
}

function Blocks({ professionalId }: { professionalId: string }) {
  const tz = useTimezone();
  const invalidate = useInvalidateAppointments();
  const today = todayIn(tz);
  const query = useQuery({
    queryKey: ['exceptions', professionalId, today],
    queryFn: () =>
      api.professionals.exceptions({
        professionalId,
        from: toInstant(today, '00:00', tz),
        to: toInstant(addDays(today, 365), '00:00', tz),
      }),
  });
  const [removing, setRemoving] = useState<AvailabilityException | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => api.professionals.removeException(id),
    onSuccess: async () => {
      await Promise.all([query.refetch(), invalidate()]);
      setRemoving(null);
    },
  });
  return (
    <Screen safeTop onRefresh={query.refetch}>
      <Text variant="title">Disponibilidad</Text>
      <Button label="Bloquear horas" icon="add" onPress={() => router.push('/block')} />
      <Query query={query}>
        {(items) =>
          items.length ? (
            <>
              <Text tone="muted">Toca un bloqueo para quitarlo.</Text>
              <Group>
                {items.map((e) => (
                  <Row
                    key={e.id}
                    icon="remove-circle-outline"
                    {...describe(e, tz)}
                    onPress={() => setRemoving(e)}
                  />
                ))}
              </Group>
            </>
          ) : (
            <Empty
              icon="time-outline"
              title="Sin bloqueos"
              message="Bloquea horas para que nadie pueda reservarlas."
            />
          )
        }
      </Query>
      <ConfirmDialog
        visible={!!removing}
        title="¿Quitar el bloqueo?"
        message={
          removing
            ? `${describe(removing, tz).title}, ${describe(removing, tz).subtitle}. Esas horas volverán a estar disponibles.`
            : ''
        }
        confirmLabel="Quitar bloqueo"
        destructive
        busy={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : null}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onCancel={() => {
          setRemoving(null);
          remove.reset();
        }}
      />
    </Screen>
  );
}
