import { minuteToTime, timeToMinute } from '@podocare/contracts';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { color, radius, space, TOUCH } from '@/components/theme';

const STEPS = [
  { delta: -60, text: '−1 h', label: 'una hora menos' },
  { delta: -15, text: '−15', label: '15 minutos menos' },
  { delta: 15, text: '+15', label: '15 minutos más' },
  { delta: 60, text: '+1 h', label: 'una hora más' },
];

/** Hora con botones: sin teclado ni formatos que validar. */
export function TimePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const move = (delta: number) =>
    onChange(minuteToTime(Math.min(23 * 60 + 45, Math.max(0, timeToMinute(value) + delta))));
  const button = (s: (typeof STEPS)[number]) => (
    <Pressable
      key={s.delta}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${s.label}`}
      onPress={() => move(s.delta)}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text variant="small" tone="primary" tabular maxFontSizeMultiplier={1.3}>
        {s.text}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="strong">{label}</Text>
      <View style={styles.row}>
        {STEPS.slice(0, 2).map(button)}
        <Text
          variant="heading"
          tabular
          style={styles.value}
          accessibilityLabel={`${label} ${value}`}
          accessibilityLiveRegion="polite"
        >
          {value}
        </Text>
        {STEPS.slice(2).map(button)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  button: {
    minWidth: TOUCH + 4,
    minHeight: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: color.borderStrong,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
  pressed: { backgroundColor: color.surfaceMuted },
  value: { flex: 1, textAlign: 'center' },
});
