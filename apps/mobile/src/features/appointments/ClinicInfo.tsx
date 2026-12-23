import { minuteToTime, WEEKDAY_LABEL, type PublicClinic } from '@podocare/contracts';
import { View } from 'react-native';
import { Group, Row, Section } from '@/components/List';
import { Text } from '@/components/Text';
import { callPhone, openMaps } from '@/lib/links';

function hours(clinic: PublicClinic) {
  return WEEKDAY_LABEL.slice(1).map((day, i) => {
    const ranges = clinic.openingHours
      .filter((r) => r.weekday === i + 1)
      .sort((a, b) => a.startMinute - b.startMinute);
    return {
      day,
      text:
        ranges
          .map((r) => `${minuteToTime(r.startMinute)}-${minuteToTime(r.endMinute)}`)
          .join(' · ') || 'Cerrado',
    };
  });
}

export function ClinicInfo({ clinic }: { clinic: PublicClinic }) {
  return (
    <Section title={clinic.name}>
      <Group>
        <Row
          icon="location-outline"
          title={clinic.address}
          subtitle={`${clinic.postalCode} ${clinic.city}`}
          onPress={() => openMaps(clinic)}
          accessibilityLabel={`Abrir en mapas: ${clinic.address}, ${clinic.city}`}
        />
        <Row
          icon="call-outline"
          title={clinic.phone}
          subtitle="Llamar a la clínica"
          onPress={() => callPhone(clinic.phone)}
        />
      </Group>
      <View>
        {hours(clinic).map((h) => (
          <View
            key={h.day}
            style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}
            accessible
          >
            <Text variant="small" tone="muted">
              {h.day}
            </Text>
            <Text variant="small" tone="muted" tabular>
              {h.text}
            </Text>
          </View>
        ))}
      </View>
    </Section>
  );
}
