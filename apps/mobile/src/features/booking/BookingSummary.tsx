import {
  formatDuration,
  formatPrice,
  spokenTime,
  toLocalDate,
  type PublicClinic,
  type Service,
} from '@podocare/contracts';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space } from '@/components/theme';
import { longDate } from '@/lib/dates';

export function BookingSummary({
  clinic,
  service,
  professionalName,
  startsAt,
}: {
  clinic: PublicClinic;
  service: Service;
  professionalName?: string;
  startsAt: string;
}) {
  return (
    <View style={styles.box}>
      <View>
        <Text variant="heading">{longDate(toLocalDate(startsAt, clinic.timezone))}</Text>
        <Text variant="heading">{spokenTime(startsAt, clinic.timezone)}</Text>
      </View>
      <View>
        <Text>
          {service.name}
          {professionalName && ` con ${professionalName}`},{' '}
          {formatDuration(service.durationMinutes)}
        </Text>
        <Text>
          {clinic.address}, {clinic.city}
        </Text>
      </View>
      <Text>
        Pagarás {formatPrice(service.priceCents)} en la clínica. Puedes cancelar gratis hasta{' '}
        {clinic.cancellationNoticeHours} horas antes.
      </Text>
      {service.preparation && <Text>Antes de venir: {service.preparation}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: space.md,
    padding: space.lg,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
  },
});
