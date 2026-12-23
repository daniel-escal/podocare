import {
  formatDuration,
  formatPrice,
  fullName,
  PAYMENT_STATUS_LABEL,
  type Appointment,
} from '@podocare/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Facts, Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Notice, Query } from '@/components/States';
import { StatusBadge } from '@/components/StatusBadge';
import { Text } from '@/components/Text';
import { Input } from '@/components/TextField';
import { space } from '@/components/theme';
import { api, errorMessage } from '@/lib/api';
import { dateTimeLabel } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { callPhone } from '@/lib/links';
import {
  isUpcoming,
  useAppointment,
  useClinic,
  useInvalidateAppointments,
  useTimezone,
} from '@/lib/queries';

export function PatientAppointment({ id, onReschedule }: { id: string; onReschedule: () => void }) {
  const query = useAppointment(id);
  return (
    <Screen safeBottom onRefresh={query.refetch}>
      <Query query={query}>{(a) => <Detail appointment={a} onReschedule={onReschedule} />}</Query>
    </Screen>
  );
}

function Detail({
  appointment: a,
  onReschedule,
}: {
  appointment: Appointment;
  onReschedule: () => void;
}) {
  const tz = useTimezone();
  const clinic = useClinic().data;
  const invalidate = useInvalidateAppointments();
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const cancel = useMutation({
    mutationFn: () => api.appointments.cancel(a.id, reason.trim() || undefined),
    onSuccess: async () => {
      successHaptic();
      await invalidate();
      setConfirming(false);
    },
  });
  const { canCancel, canReschedule } = a.permissions;
  const upcoming = isUpcoming(a);
  const blocked = upcoming && (!canCancel || !canReschedule);
  const blockedText = () => {
    const what =
      !canCancel && !canReschedule
        ? 'cambiarla ni cancelarla'
        : !canCancel
          ? 'cancelarla'
          : 'cambiarla';
    const hours = !canCancel ? clinic?.cancellationNoticeHours : clinic?.rescheduleNoticeHours;
    return `Ya no puedes ${what} desde la app: hay que avisar con al menos ${hours ?? 24} horas de antelación. Llama a la clínica y lo vemos.`;
  };

  return (
    <>
      <View style={{ gap: space.sm }}>
        <StatusBadge status={a.status} />
        <Text variant="title">{a.service.name}</Text>
        <Text variant="heading" tabular>
          {dateTimeLabel(a.startsAt, tz)}
        </Text>
      </View>
      {cancel.isSuccess && <Notice tone="success">Cita cancelada</Notice>}
      <Facts
        items={[
          ['Profesional', `${fullName(a.professional)}, ${a.professional.title}`],
          ['Duración', formatDuration(a.durationMinutes)],
          [
            'Precio',
            a.payment
              ? `${formatPrice(a.priceCents)} · ${PAYMENT_STATUS_LABEL[a.payment.status]}`
              : formatPrice(a.priceCents),
          ],
          ...(clinic
            ? [['Clínica', `${clinic.name}, ${clinic.address}, ${clinic.city}`] as [string, string]]
            : []),
          ...(a.cancelReason
            ? [['Motivo de cancelación', a.cancelReason] as [string, string]]
            : []),
        ]}
      />
      {upcoming && a.service.preparation && (
        <Section title="Antes de venir">
          <Text>{a.service.preparation}</Text>
        </Section>
      )}
      <View style={{ gap: space.md }}>
        {canReschedule && <Button label="Cambiar fecha u hora" onPress={onReschedule} />}
        {canCancel && (
          <Button label="Cancelar cita" variant="danger" onPress={() => setConfirming(true)} />
        )}
        {blocked && clinic && (
          <>
            <Notice tone="warning">{blockedText()}</Notice>
            <Button
              label={`Llamar al ${clinic.phone}`}
              icon="call-outline"
              variant="secondary"
              onPress={() => callPhone(clinic.phone)}
            />
          </>
        )}
      </View>
      <ConfirmDialog
        visible={confirming}
        title="¿Cancelar la cita?"
        message={`${a.service.name} · ${dateTimeLabel(a.startsAt, tz)}`}
        confirmLabel="Cancelar cita"
        cancelLabel="Mantener cita"
        destructive
        busy={cancel.isPending}
        error={cancel.error ? errorMessage(cancel.error) : null}
        onConfirm={() => cancel.mutate()}
        onCancel={() => setConfirming(false)}
      >
        <Input label="Motivo (opcional)" value={reason} onChangeText={setReason} maxLength={200} />
      </ConfirmDialog>
    </>
  );
}
