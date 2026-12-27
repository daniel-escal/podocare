import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from '@podocare/contracts';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { color, font, radius, space } from './theme';

const look: Record<AppointmentStatus, { bg: string; fg: string }> = {
  CONFIRMED: { bg: color.infoSoft, fg: color.info },
  COMPLETED: { bg: color.accentSoft, fg: color.onAccentSoft },
  CANCELLED: { bg: color.dangerSoft, fg: color.danger },
  NO_SHOW: { bg: color.warningSoft, fg: color.warning },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <View style={[styles.badge, { backgroundColor: look[status].bg }]}>
      <Text variant="small" style={[styles.text, { color: look[status].fg }]}>
        {APPOINTMENT_STATUS_LABEL[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  text: { fontFamily: font.semibold },
});
