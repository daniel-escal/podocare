import { formatTime, toLocalDate } from '@podocare/contracts';
import { Pressable, StyleSheet } from 'react-native';
import { longDate } from '@/lib/dates';
import { Text } from './Text';
import { color, radius, space } from './theme';

/** La cita que importa ahora: la única superficie oscura de la pantalla. */
export function Highlight({
  label,
  startsAt,
  timezone,
  title,
  subtitle,
  onPress,
}: {
  label: string;
  startsAt: string;
  timezone: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const date = longDate(toLocalDate(startsAt, timezone));
  const time = formatTime(startsAt, timezone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${date} a las ${time}. ${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.box, pressed && styles.pressed]}
    >
      <Text variant="small" tone="onPrimary">
        {label}
      </Text>
      <Text variant="figure" tone="onPrimary">
        {time}
      </Text>
      <Text variant="strong" tone="onPrimary">
        {date}
      </Text>
      <Text tone="onPrimary" style={styles.title}>
        {title}
      </Text>
      <Text variant="small" tone="onPrimary">
        {subtitle}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.primary, borderRadius: radius.lg, padding: space.xl },
  pressed: { backgroundColor: color.primaryPressed },
  title: { marginTop: space.md },
});
