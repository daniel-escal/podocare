import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { color, space } from '@/components/theme';

export const STEPS = ['Servicio', 'Profesional', 'Fecha', 'Hora', 'Tus datos', 'Revisar'] as const;

export function Progress({
  step,
  onBack,
  summary,
}: {
  step: number;
  onBack: () => void;
  summary: string;
}) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.head}>
        <Text
          variant="small"
          tone="muted"
          style={{ flex: 1 }}
        >{`Paso ${step + 1} de ${STEPS.length}`}</Text>
        {step > 0 && <Button label="Atrás" icon="arrow-back" variant="link" onPress={onBack} />}
      </View>
      <View
        style={styles.bar}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Progreso de la reserva"
        accessibilityValue={{ min: 1, max: STEPS.length, now: step + 1 }}
      >
        {STEPS.map((name, i) => (
          <View key={name} style={[styles.segment, i <= step && styles.done]} />
        ))}
      </View>
      {!!summary && (
        <Text variant="small" tone="muted">
          {summary}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  bar: { flexDirection: 'row', gap: space.xs },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: color.border },
  done: { backgroundColor: color.primary },
});
