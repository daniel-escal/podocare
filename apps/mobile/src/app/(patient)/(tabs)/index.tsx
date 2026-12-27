import { Ionicons } from '@expo/vector-icons';
import { fullName } from '@podocare/contracts';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Highlight } from '@/components/Highlight';
import { Screen } from '@/components/Screen';
import { Empty, Query } from '@/components/States';
import { Text } from '@/components/Text';
import { color, font, radius, space, TOUCH } from '@/components/theme';
import { ClinicInfo } from '@/features/appointments/ClinicInfo';
import {
  splitAppointments,
  useClinic,
  useMyAppointments,
  useNotifications,
  useTimezone,
} from '@/lib/queries';
import { useUser } from '@/lib/session';

export default function Home() {
  const user = useUser();
  const tz = useTimezone();
  const clinic = useClinic();
  const appointments = useMyAppointments();
  const notifications = useNotifications();
  const unread = notifications.data?.unread ?? 0;
  const refresh = () => Promise.all([clinic, appointments, notifications].map((q) => q.refetch()));

  return (
    <Screen safeTop onRefresh={refresh}>
      <View style={styles.head}>
        <Text variant="title" style={{ flex: 1 }}>
          Hola, {user.firstName}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
          onPress={() => router.push('/notifications')}
          style={styles.bell}
        >
          <Ionicons name="notifications-outline" size={24} color={color.primary} />
          {unread > 0 && (
            <View style={styles.badge}>
              <Text tabular tone="onPrimary" style={styles.badgeText} maxFontSizeMultiplier={1.2}>
                {unread > 9 ? '9+' : unread}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      <Query query={appointments} rows={1}>
        {({ items }) => {
          const next = splitAppointments(items).upcoming[0];
          return (
            <View style={{ gap: space.md }}>
              {next ? (
                <Highlight
                  label="Tu próxima cita"
                  startsAt={next.startsAt}
                  timezone={tz}
                  title={next.service.name}
                  subtitle={fullName(next.professional)}
                  onPress={() => router.push(`/appointment/${next.id}`)}
                />
              ) : (
                <Empty title="No tienes citas pendientes" message="Pide una en tres pasos." />
              )}
              <Button label="Reservar cita" icon="add" onPress={() => router.navigate('/book')} />
            </View>
          );
        }}
      </Query>

      <Query query={clinic}>{(data) => <ClinicInfo clinic={data} />}</Query>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bell: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    paddingHorizontal: 4,
    borderRadius: radius.lg,
    backgroundColor: color.danger,
    alignItems: 'center',
  },
  badgeText: { fontFamily: font.bold, fontSize: 11 },
});
