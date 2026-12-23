import { Ionicons } from '@expo/vector-icons';
import { formatDuration, formatPrice, fullName } from '@podocare/contracts';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Facts, Section } from '@/components/List';
import { Screen } from '@/components/Screen';
import { Query } from '@/components/States';
import { Text } from '@/components/Text';
import { color, space } from '@/components/theme';
import { dateTimeLabel } from '@/lib/dates';
import { registerForPush } from '@/lib/push';
import { useAppointment, useClinic, useTimezone } from '@/lib/queries';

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
      <View style={{ alignItems: 'center', gap: space.sm, paddingTop: insets.top + space.lg }}>
        <Ionicons name="checkmark-circle" size={56} color={color.accent} />
        <Text variant="title">Cita confirmada</Text>
      </View>
      <Query query={query}>
        {(a) => (
          <>
            <Facts
              items={[
                ['Fecha', dateTimeLabel(a.startsAt, tz)],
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
