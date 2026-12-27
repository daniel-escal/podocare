import { formatDuration, formatPrice, fullName, toLocalDate } from '@podocare/contracts';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Facts, Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Query } from '@/components/States';
import { Text } from '@/components/Text';
import { color, radius, space } from '@/components/theme';
import { BigTime } from '@/features/booking/BigTime';
import { longDate } from '@/lib/dates';
import { registerForPush } from '@/lib/push';
import { useAppointment, useClinic, useTimezone } from '@/lib/queries';
import huellas from '../../../../assets/huellas.jpg';

export default function Booked() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useAppointment(id);
  const clinic = useClinic().data;
  const tz = useTimezone();
  const insets = useSafeAreaInsets();

  // El permiso de avisos se pide aquí, cuando ya hay una cita que recordar.
  useEffect(() => void registerForPush({ ask: true }), []);

  const leave = (to: '/' | '/appointments') => {
    router.dismissAll();
    router.navigate(to);
  };
  return (
    <Screen
      footer={
        <View style={{ gap: space.sm, paddingBottom: insets.bottom }}>
          <Button label="Ver mis citas" onPress={() => leave('/appointments')} />
          <Button label="Volver al inicio" variant="link" onPress={() => leave('/')} />
        </View>
      }
    >
      <Query query={query}>
        {(a) => (
          <>
            <View style={[styles.done, { marginTop: insets.top }]}>
              <View style={styles.photo}>
                <Image source={huellas} style={styles.fill} resizeMode="cover" alt="" />
              </View>
              <Text variant="title" tone="onPrimary">
                Cita confirmada
              </Text>
              <View>
                <Text variant="heading" tone="onPrimary">
                  {longDate(toLocalDate(a.startsAt, tz))}
                </Text>
                <BigTime startsAt={a.startsAt} timezone={tz} tone="onPrimary" />
              </View>
            </View>
            <Facts
              items={[
                ['Servicio', `${a.service.name} · ${formatDuration(a.durationMinutes)}`],
                ['Profesional', fullName(a.professional)],
                ['Precio', `${formatPrice(a.priceCents)}, se paga en la clínica`],
                ...(clinic
                  ? [
                      ['Clínica', `${clinic.name}, ${clinic.address}, ${clinic.city}`] as [
                        string,
                        string,
                      ],
                    ]
                  : []),
              ]}
            />
            <Section title="Antes de venir">
              <Text>{a.service.preparation ?? 'No necesitas preparar nada especial.'}</Text>
            </Section>
          </>
        )}
      </Query>
    </Screen>
  );
}

const styles = StyleSheet.create({
  done: {
    gap: space.lg,
    padding: space.xl,
    paddingTop: 0,
    overflow: 'hidden',
    backgroundColor: color.primary,
    borderRadius: radius.lg,
  },
  photo: { height: 130, marginHorizontal: -space.xl },
  fill: { width: '100%', height: '100%' },
});
