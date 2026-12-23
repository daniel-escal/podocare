import {
  APPOINTMENT_STATUS_LABEL,
  formatTime,
  fullName,
  type Appointment,
} from '@podocare/contracts';
import { Pressable, StyleSheet, View } from 'react-native';
import { longDate } from '@/lib/dates';
import { toLocalDate } from '@podocare/contracts';
import { StatusBadge } from './StatusBadge';
import { Text } from './Text';
import { color, space } from './theme';

interface Props {
  appointment: Appointment;
  timezone: string;
  onPress: () => void;
  /** En la agenda del personal manda la hora y el paciente; para el paciente, la fecha y el servicio. */
  audience: 'patient' | 'staff';
  showProfessional?: boolean;
}

export function AppointmentItem({
  appointment: a,
  timezone,
  onPress,
  audience,
  showProfessional,
}: Props) {
  const staff = audience === 'staff';
  const time = formatTime(a.startsAt, timezone);
  const title = staff ? fullName(a.patient) : a.service.name;
  const lines = staff
    ? [a.service.name, showProfessional ? fullName(a.professional) : null]
    : [longDate(toLocalDate(a.startsAt, timezone)), fullName(a.professional)];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[time, title, ...lines, APPOINTMENT_STATUS_LABEL[a.status]]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text variant="heading" tabular style={styles.time}>
        {time}
      </Text>
      <View style={styles.body}>
        <Text variant="strong">{title}</Text>
        {lines.filter(Boolean).map((l) => (
          <Text key={l} variant="small" tone="muted">
            {l}
          </Text>
        ))}
        {a.status !== 'CONFIRMED' && <StatusBadge status={a.status} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, padding: space.lg },
  pressed: { backgroundColor: color.surfaceMuted },
  time: { minWidth: 58 },
  body: { flex: 1, minWidth: 180, gap: 2 },
});
