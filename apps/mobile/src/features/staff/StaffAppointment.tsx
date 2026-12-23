import { formatDuration, formatShortDate, fullName, type Appointment } from '@podocare/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Facts, Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Notice, Query } from '@/components/States';
import { StatusBadge } from '@/components/StatusBadge';
import { Text } from '@/components/Text';
import { space } from '@/components/theme';
import { api, errorMessage } from '@/lib/api';
import { dateTimeLabel } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { callPhone } from '@/lib/links';
import { useAppointment, useInvalidateAppointments, useTimezone } from '@/lib/queries';

export function StaffAppointment({ id }: { id: string }) {
  const query = useAppointment(id);
  return (
    <Screen safeBottom onRefresh={query.refetch}>
      <Query query={query}>{(a) => <Detail appointment={a} />}</Query>
    </Screen>
  );
}

function PatientHistory({ id }: { id: string }) {
  const tz = useTimezone();
  const query = useQuery({ queryKey: ['patients', id], queryFn: () => api.patients.get(id) });
  return (
    <Section title="Paciente">
      <Query query={query} rows={2}>
        {(p) => (
          <Facts
            items={[
              ['Teléfono', p.phone],
              ['Correo', p.email ?? 'Sin correo'],
              ['Última visita', p.lastVisitAt ? formatShortDate(p.lastVisitAt, tz) : 'Primera vez'],
              [
                'Citas',
                `Total: ${p.appointmentCount} · Canceladas: ${p.cancelledCount} · Sin asistir: ${p.noShowCount}`,
              ],
              ...(p.adminNotes
                ? [['Notas administrativas', p.adminNotes] as [string, string]]
                : []),
            ]}
          />
        )}
      </Query>
    </Section>
  );
}

type Action = 'complete' | 'noShow';
const COPY = {
  complete: {
    button: 'Marcar como completada',
    title: '¿Completar la cita?',
    done: 'Cita completada',
  },
  noShow: {
    button: 'No asistió',
    title: '¿Marcar que no asistió?',
    done: 'Marcada como «No asistió»',
  },
};

function Detail({ appointment: a }: { appointment: Appointment }) {
  const tz = useTimezone();
  const invalidate = useInvalidateAppointments();
  const [pending, setPending] = useState<Action | null>(null);
  const act = useMutation({
    mutationFn: (action: Action) => api.appointments[action](a.id),
    onSuccess: async () => {
      successHaptic();
      await invalidate();
      setPending(null);
    },
  });
  const { canComplete, canMarkNoShow } = a.permissions;
  return (
    <>
      <View style={{ gap: space.sm }}>
        <StatusBadge status={a.status} />
        <Text variant="title">{fullName(a.patient)}</Text>
        <Text variant="heading" tabular>
          {dateTimeLabel(a.startsAt, tz)}
        </Text>
      </View>
      {act.isSuccess && <Notice tone="success">{COPY[act.variables].done}</Notice>}
      <View style={{ gap: space.md }}>
        {canComplete && (
          <Button
            label={COPY.complete.button}
            icon="checkmark"
            onPress={() => setPending('complete')}
          />
        )}
        {canMarkNoShow && (
          <Button
            label={COPY.noShow.button}
            variant="secondary"
            onPress={() => setPending('noShow')}
          />
        )}
        {a.status === 'CONFIRMED' && !canComplete && !canMarkNoShow && (
          <Text variant="small" tone="muted">
            Podrás marcarla como completada o no asistida cuando llegue su hora.
          </Text>
        )}
        <Button
          label={`Llamar al ${a.patient.phone}`}
          icon="call-outline"
          variant="secondary"
          onPress={() => callPhone(a.patient.phone)}
        />
      </View>
      <Facts
        items={[
          ['Servicio', `${a.service.name} · ${formatDuration(a.durationMinutes)}`],
          ['Profesional', fullName(a.professional)],
          ...(a.cancelReason
            ? [['Motivo de cancelación', a.cancelReason] as [string, string]]
            : []),
        ]}
      />
      <PatientHistory id={a.patient.id} />
      <ConfirmDialog
        visible={pending !== null}
        title={pending ? COPY[pending].title : ''}
        message={`${fullName(a.patient)} · ${dateTimeLabel(a.startsAt, tz)}`}
        confirmLabel={pending ? COPY[pending].button : ''}
        busy={act.isPending}
        error={act.error ? errorMessage(act.error) : null}
        onConfirm={() => pending && act.mutate(pending)}
        onCancel={() => {
          setPending(null);
          act.reset();
        }}
      />
    </>
  );
}
